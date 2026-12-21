import { NextResponse } from "next/server";
import { ID, Query } from "node-appwrite";
import { appwriteConfig } from "@/lib/appwrite/config";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { hashAccountantInviteToken, verifyAccountantInviteToken } from "@/lib/server/accountant-invites";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { token?: string; password?: string };
    const token = body.token?.trim() ?? "";
    const password = body.password ?? "";
    if (!token || !verifyAccountantInviteToken(token)) {
      return NextResponse.json({ error: "O link do convite é inválido." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "A palavra-passe deve ter pelo menos 8 caracteres." }, { status: 400 });
    }

    const { databases, users, teams } = createAppwriteAdminClient();
    const result = await databases.listDocuments({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.accountantInvites,
      queries: [Query.equal("tokenHash", hashAccountantInviteToken(token)), Query.limit(1)],
    });
    const invite = result.documents[0];
    if (!invite) return NextResponse.json({ error: "Convite não encontrado." }, { status: 404 });
    if (String(invite.status) !== "pending") {
      return NextResponse.json({ error: "Este convite já foi utilizado ou revogado." }, { status: 410 });
    }
    if (new Date(String(invite.expiresAt)).getTime() <= Date.now()) {
      return NextResponse.json({ error: "O convite expirou." }, { status: 410 });
    }

    const name = String(invite.name);
    const email = String(invite.email).toLowerCase();
    const companyId = String(invite.companyId);
    let userId = "";

    const existingUsers = await users.list({ queries: [Query.equal("email", email), Query.limit(1)] });
    if (existingUsers.users.length > 0) {
      userId = existingUsers.users[0].$id;
      await users.updatePassword({ userId, password });
      await users.updateName({ userId, name });
    } else {
      userId = ID.unique();
      await users.create({ userId, email, password, name });
    }

    const now = new Date().toISOString();
    const collaborators = await databases.listDocuments({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.collaborators,
      queries: [Query.equal("companyId", companyId), Query.equal("email", email), Query.limit(1)],
    });

    const collaboratorData = {
      companyId,
      name,
      email,
      role: "CONTABILISTA",
      permissionsJson: JSON.stringify(["accounting.read", "accounting.write", "reports.read"]),
      status: "active",
      invitedByUserId: String(invite.createdByUserId),
      invitedAt: String(invite.createdAt),
      activatedAt: now,
      removedAt: null,
      removedByUserId: null,
      lastInviteId: invite.$id,
    };

    if (collaborators.documents.length > 0) {
      await databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.collaborators,
        documentId: collaborators.documents[0].$id,
        data: collaboratorData,
      });
    } else {
      await databases.createDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.collaborators,
        documentId: ID.unique(),
        data: collaboratorData,
      });
    }

    await databases.updateDocument({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.accountantInvites,
      documentId: invite.$id,
      data: { status: "accepted", collaboratorId: userId, acceptedAt: now },
    });

    const olderInvites = await databases.listDocuments({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.accountantInvites,
      queries: [Query.equal("companyId", companyId), Query.equal("email", email), Query.limit(100)],
    });
    await Promise.all(olderInvites.documents
      .filter((item) => item.$id !== invite.$id && String(item.status) === "pending")
      .map((item) => databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.accountantInvites,
        documentId: item.$id,
        data: { status: "revoked", revokedAt: now },
      })));

    const company = await databases.getDocument({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.companies,
      documentId: companyId,
    });
    if (company.teamId) {
      try {
        await teams.createMembership({
          teamId: String(company.teamId),
          roles: ["accountant"],
          userId,
        });
      } catch (error) {
        console.error("Não foi possível criar a adesão à equipa Appwrite.", error);
      }
    }

    return NextResponse.json({ email, name, userId, companyId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não foi possível concluir o primeiro acesso." },
      { status: 500 },
    );
  }
}
