import { NextResponse } from "next/server";
import { ID, Query } from "node-appwrite";
import { appwriteConfig } from "@/lib/appwrite/config";
import { createAppwriteAdminClient, verifyAppwriteJwt } from "@/lib/appwrite/server";
import { createAccountantInviteToken, getInviteLifetimeMs, hashAccountantInviteToken } from "@/lib/server/accountant-invites";

function getBearerJwt(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

async function authorizeCompanyOwner(request: Request, companyId: string) {
  const jwt = getBearerJwt(request);
  if (!jwt) throw Object.assign(new Error("Autenticação obrigatória."), { status: 401 });
  const user = await verifyAppwriteJwt(jwt);
  const { databases } = createAppwriteAdminClient();
  const company = await databases.getDocument({
    databaseId: appwriteConfig.databaseId,
    collectionId: appwriteConfig.collections.companies,
    documentId: companyId,
  });
  if (String(company.ownerUserId ?? "") !== user.$id) {
    throw Object.assign(new Error("Apenas o administrador da empresa pode gerir contabilistas."), { status: 403 });
  }
  return { user, company };
}

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("Collection with the requested ID") && message.includes("could not be found")) {
    return NextResponse.json(
      { error: "O schema dos convites ainda não foi criado no Appwrite. Execute `npm run setup:appwrite` e tente novamente." },
      { status: 503 },
    );
  }
  const status = typeof error === "object" && error && "status" in error
    ? Number((error as { status: number }).status)
    : 500;
  return NextResponse.json(
    { error: message || "Não foi possível criar o convite." },
    { status: status >= 400 && status < 600 ? status : 500 },
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { companyId?: string; name?: string; email?: string; resendInviteId?: string };
    const companyId = body.companyId?.trim() ?? "";
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    if (!companyId) return NextResponse.json({ error: "Empresa obrigatória." }, { status: 400 });
    if (name.length < 2) return NextResponse.json({ error: "Indique o nome do contabilista." }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Indique um e-mail válido." }, { status: 400 });
    }

    const { user, company } = await authorizeCompanyOwner(request, companyId);
    const { databases } = createAppwriteAdminClient();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + getInviteLifetimeMs()).toISOString();

    const existingInvites = await databases.listDocuments({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.accountantInvites,
      queries: [Query.equal("companyId", companyId), Query.equal("email", email), Query.limit(100)],
    });
    if (!body.resendInviteId) {
      await Promise.all(existingInvites.documents
        .filter((invite) => String(invite.status) === "pending")
        .map((invite) => databases.updateDocument({
          databaseId: appwriteConfig.databaseId,
          collectionId: appwriteConfig.collections.accountantInvites,
          documentId: invite.$id,
          data: { status: "revoked", revokedAt: now.toISOString() },
        })));
    }

    if (body.resendInviteId) {
      const oldInvite = await databases.getDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.accountantInvites,
        documentId: body.resendInviteId,
      });
      if (String(oldInvite.companyId) !== companyId || String(oldInvite.status) === "accepted") {
        return NextResponse.json({ error: "Convite inválido para reenvio." }, { status: 400 });
      }
      await databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.accountantInvites,
        documentId: body.resendInviteId,
        data: { status: "revoked", revokedAt: now.toISOString() },
      });
    }

    const token = createAccountantInviteToken();
    const invite = await databases.createDocument({
      databaseId: appwriteConfig.databaseId,
      collectionId: appwriteConfig.collections.accountantInvites,
      documentId: ID.unique(),
      data: {
        companyId,
        name,
        email,
        role: "CONTABILISTA",
        tokenHash: hashAccountantInviteToken(token),
        status: "pending",
        expiresAt,
        createdByUserId: user.$id,
        createdByName: user.name || "",
        createdAt: now.toISOString(),
      },
    });

    const link = `${new URL(request.url).origin}/primeiro-acesso?token=${encodeURIComponent(token)}`;
    return NextResponse.json({ inviteId: invite.$id, link, expiresAt, name, email, companyName: String(company.name ?? "") });
  } catch (error) {
    return errorResponse(error);
  }
}
