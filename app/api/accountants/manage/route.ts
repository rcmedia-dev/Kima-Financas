import { NextResponse } from "next/server";
import { Query } from "node-appwrite";
import { appwriteConfig } from "@/lib/appwrite/config";
import { createAppwriteAdminClient, verifyAppwriteJwt } from "@/lib/appwrite/server";

export async function POST(request: Request) {
  try {
    const header = request.headers.get("authorization") ?? "";
    const jwt = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!jwt) return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401 });
    const user = await verifyAppwriteJwt(jwt);
    const body = await request.json() as { companyId?: string; collaboratorId?: string; action?: "activate" | "disable" | "remove" };
    const companyId = body.companyId?.trim() ?? "";
    if (!companyId || !body.collaboratorId || !body.action) {
      return NextResponse.json({ error: "Dados da operação incompletos." }, { status: 400 });
    }

    const { databases, teams } = createAppwriteAdminClient();
    const company = await databases.getDocument({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.companies,
      documentId: companyId,
    });
    if (String(company.ownerUserId ?? "") !== user.$id) {
      return NextResponse.json({ error: "Apenas o administrador pode gerir colaboradores." }, { status: 403 });
    }

    let collaborator;
    try {
      collaborator = await databases.getDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.collaborators,
        documentId: body.collaboratorId,
      });
    } catch {
      const found = await databases.listDocuments({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.collaborators,
        queries: [
          Query.equal("companyId", companyId),
          Query.equal("email", body.collaboratorId.toLowerCase()),
          Query.limit(1),
        ],
      });
      collaborator = found.documents[0];
    }
    if (!collaborator) {
      return NextResponse.json({ error: "Colaborador não encontrado." }, { status: 404 });
    }
    if (String(collaborator.companyId) !== companyId) {
      return NextResponse.json({ error: "Colaborador não pertence a esta empresa." }, { status: 404 });
    }

    const now = new Date().toISOString();
    if (body.action === "remove") {
      await databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.collaborators,
        documentId: collaborator.$id,
        data: { status: "removed", removedAt: now, removedByUserId: user.$id, disabledAt: now },
      });
      const invites = await databases.listDocuments({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.accountantInvites,
        queries: [Query.equal("companyId", companyId), Query.equal("email", String(collaborator.email).toLowerCase()), Query.limit(100)],
      });
      await Promise.all(invites.documents.map((invite) => databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.accountantInvites,
        documentId: invite.$id,
        data: { status: "revoked", revokedAt: now },
      }).catch(() => undefined)));
      if (company.teamId) {
        try {
          const memberships = await teams.listMemberships({ teamId: String(company.teamId) });
          await Promise.all(memberships.memberships
            .filter((membership) => membership.userEmail?.toLowerCase() === String(collaborator.email).toLowerCase())
            .map((membership) => teams.deleteMembership({ teamId: String(company.teamId), membershipId: membership.$id })));
        } catch (error) {
          console.error("Não foi possível revogar a adesão Appwrite Teams.", error);
        }
      }
    } else {
      await databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.collaborators,
        documentId: collaborator.$id,
        data: body.action === "activate"
          ? { status: "active", activatedAt: now, disabledAt: null, removedAt: null }
          : { status: "disabled", disabledAt: now },
      });
      if (company.teamId) {
        try {
          const memberships = await teams.listMemberships({ teamId: String(company.teamId) });
          if (body.action === "disable") {
            await Promise.all(memberships.memberships
              .filter((membership) => membership.userEmail?.toLowerCase() === String(collaborator.email).toLowerCase())
              .map((membership) => teams.deleteMembership({ teamId: String(company.teamId), membershipId: membership.$id })));
          } else {
            const acceptedInvites = await databases.listDocuments({
              databaseId: appwriteConfig.databaseId,
              collectionId: appwriteConfig.collections.accountantInvites,
              queries: [Query.equal("companyId", companyId), Query.equal("email", String(collaborator.email).toLowerCase()), Query.limit(10)],
            });
            const accepted = acceptedInvites.documents.find((invite) => String(invite.status) === "accepted");
            if (accepted?.collaboratorId) {
              await teams.createMembership({
                teamId: String(company.teamId),
                roles: ["accountant"],
                userId: String(accepted.collaboratorId),
              });
            }
          }
        } catch (error) {
          console.error("Não foi possível atualizar a adesão Appwrite Teams.", error);
        }
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não foi possível concluir a operação." },
      { status: 500 },
    );
  }
}
