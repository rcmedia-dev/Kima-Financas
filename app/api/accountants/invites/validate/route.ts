import { NextResponse } from "next/server";
import { Query } from "node-appwrite";
import { appwriteConfig } from "@/lib/appwrite/config";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { hashAccountantInviteToken, verifyAccountantInviteToken } from "@/lib/server/accountant-invites";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token")?.trim() ?? "";
  if (!token || !verifyAccountantInviteToken(token)) {
    return NextResponse.json({ error: "O link do convite é inválido." }, { status: 400 });
  }

  try {
    const { databases } = createAppwriteAdminClient();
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
      await databases.updateDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId: appwriteConfig.collections.accountantInvites,
        documentId: invite.$id,
        data: { status: "expired" },
      });
      return NextResponse.json({ error: "O convite expirou." }, { status: 410 });
    }
    return NextResponse.json({
      name: String(invite.name),
      email: String(invite.email),
      role: String(invite.role),
      expiresAt: String(invite.expiresAt),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não foi possível validar o convite." },
      { status: 500 },
    );
  }
}
