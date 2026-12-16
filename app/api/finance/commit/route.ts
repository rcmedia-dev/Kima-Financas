import { NextResponse } from "next/server";
import { AppwriteException, ID, Permission, Query, Role, type Databases } from "node-appwrite";
import { appwriteConfig } from "@/lib/appwrite/config";
import { createAppwriteAdminClient, verifyAppwriteJwt } from "@/lib/appwrite/server";
import type {
  AppSettings,
  FinanceAccount,
  FinanceDue,
  FinanceMovement,
  JournalEntry,
} from "@/types/finance";

type CommitPayload = {
  companyId: string;
  operationId?: string;
  accounts?: FinanceAccount[];
  dues?: FinanceDue[];
  movements?: FinanceMovement[];
  journalEntries?: JournalEntry[];
};

function buildServerPermissions(ownerUserId: string, teamId?: string): string[] {
  const perms = [
    Permission.read(Role.user(ownerUserId)),
    Permission.update(Role.user(ownerUserId)),
    Permission.delete(Role.user(ownerUserId)),
  ];
  if (teamId) {
    perms.push(
      Permission.read(Role.team(teamId)),
      Permission.update(Role.team(teamId)),
      Permission.delete(Role.team(teamId)),
    );
  }
  return perms;
}

function toSafeDocId(rawId?: string): string {
  if (rawId && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(rawId)) {
    return rawId;
  }
  return ID.unique();
}

async function serverUpsert(
  databases: Databases,
  collectionId: string,
  documentId: string,
  data: Record<string, unknown>,
  permissions: string[],
) {
  const safeId = toSafeDocId(documentId);
  try {
    await databases.updateDocument({
      databaseId: appwriteConfig.databaseId,
      collectionId,
      documentId: safeId,
      data,
      permissions,
    });
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      await databases.createDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId,
        documentId: safeId,
        data,
        permissions,
      });
      return;
    }
    throw error;
  }
}

function validatePostedEntry(entry: JournalEntry, accounting?: AppSettings["accounting"]): string | null {
  if (entry.status !== "Contabilizado") return null;
  if (!Array.isArray(entry.lines) || entry.lines.length < 2) {
    return `Lançamento ${entry.documentNumber || entry.id} precisa de pelo menos 2 linhas.`;
  }
  let debitTotal = 0;
  let creditTotal = 0;
  for (const line of entry.lines) {
    const d = Number(line.debit ?? 0);
    const c = Number(line.credit ?? 0);
    if (!Number.isFinite(d) || !Number.isFinite(c) || d < 0 || c < 0 || (d === 0) === (c === 0)) {
      return `Linha inválida no lançamento ${entry.documentNumber || entry.id}.`;
    }
    debitTotal += d;
    creditTotal += c;
  }
  if (Math.abs(debitTotal - creditTotal) >= 0.01) {
    return `Lançamento ${entry.documentNumber || entry.id} desequilibrado (débito ≠ crédito).`;
  }
  if (accounting?.lockClosedPeriod && Array.isArray(accounting.closedPeriods)) {
    const period = entry.date.slice(0, 7);
    if (accounting.closedPeriods.includes(period)) {
      return `O período contabilístico ${period} está fechado.`;
    }
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") ?? "";
    const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!jwt) {
      return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401 });
    }

    const user = await verifyAppwriteJwt(jwt);
    const body = (await request.json()) as CommitPayload;
    const companyId = typeof body.companyId === "string" ? body.companyId.trim() : "";
    if (!companyId) {
      return NextResponse.json({ error: "companyId é obrigatório." }, { status: 400 });
    }

    const { databases, teams } = createAppwriteAdminClient();
    const { databaseId, collections } = appwriteConfig;

    const companyDoc = await databases.getDocument({
      databaseId,
      collectionId: collections.companies,
      documentId: companyId,
    });

    const ownerUserId = String(companyDoc.ownerUserId ?? "");
    const teamId = companyDoc.teamId ? String(companyDoc.teamId) : undefined;

    let authorized = ownerUserId === user.$id;
    if (!authorized && teamId) {
      const memberships = await teams.listMemberships({ teamId });
      authorized = memberships.memberships.some((m) => m.userId === user.$id && m.confirm);
    }
    if (!authorized) {
      return NextResponse.json({ error: "Sem permissão para esta empresa." }, { status: 403 });
    }

    let accountingSettings: AppSettings["accounting"] | undefined;
    try {
      const parsedSettings = JSON.parse(String(companyDoc.settingsJson ?? "{}")) as Partial<AppSettings>;
      accountingSettings = parsedSettings.accounting;
    } catch {
      accountingSettings = undefined;
    }

    const accounts = Array.isArray(body.accounts) ? body.accounts : [];
    const dues = Array.isArray(body.dues) ? body.dues : [];
    const movements = Array.isArray(body.movements) ? body.movements : [];
    const journalEntries = Array.isArray(body.journalEntries) ? body.journalEntries : [];

    for (const entry of journalEntries) {
      const err = validatePostedEntry(entry, accountingSettings);
      if (err) {
        return NextResponse.json({ error: err }, { status: 422 });
      }
    }

    if (body.operationId) {
      const existingEntries = await databases.listDocuments({
        databaseId,
        collectionId: collections.journalEntries,
        queries: [
          Query.equal("companyId", companyId),
          Query.equal("operationId", body.operationId),
          Query.limit(1),
        ],
      });
      if (existingEntries.documents.length > 0) {
        return NextResponse.json({ ok: true, deduplicated: true });
      }
    }

    const permissions = buildServerPermissions(ownerUserId, teamId);

    await Promise.all([
      ...accounts.map((account) =>
        serverUpsert(
          databases,
          collections.financeAccounts,
          account.id,
          {
            companyId,
            name: account.name,
            detail: account.detail,
            balance: account.balance,
            icon: account.icon,
            tone: account.tone,
            kind: account.kind,
            institution: account.institution,
            accountNumber: account.accountNumber,
            iban: account.iban,
            currency: account.currency,
            ledgerAccountCode: account.ledgerAccountCode,
            active: account.active,
            openingDate: account.openingDate,
          },
          permissions,
        ),
      ),
      ...dues.map((due) =>
        serverUpsert(
          databases,
          collections.financeDues,
          due.id,
          {
            companyId,
            internalNumber: due.internalNumber ?? null,
            title: due.title,
            documentNumber: due.documentNumber,
            counterparty: due.counterparty,
            counterpartyId: due.counterpartyId ?? null,
            counterpartyAccountCode: due.counterpartyAccountCode ?? null,
            issueDate: due.issueDate,
            dueDate: due.dueDate,
            amount: due.amount,
            paidAmount: due.paidAmount,
            direction: due.direction,
            status: due.status,
            counterAccountCode: due.counterAccountCode,
            journalEntryId: due.journalEntryId ?? null,
            settlementAccountId: due.settlementAccountId ?? null,
            settledAt: due.settledAt ?? null,
            operationId: due.operationId ?? null,
          },
          permissions,
        ),
      ),
      ...movements.map((movement) =>
        serverUpsert(
          databases,
          collections.financeMovements,
          movement.id,
          {
            companyId,
            accountId: movement.accountId,
            date: movement.date,
            description: movement.description,
            type: movement.type,
            direction: movement.direction,
            amount: movement.amount,
            transferId: movement.transferId ?? null,
            dueId: movement.dueId ?? null,
            category: movement.category,
            reference: movement.reference,
            journalEntryId: movement.journalEntryId ?? null,
            reconciled: movement.reconciled,
            operationId: movement.operationId ?? null,
          },
          permissions,
        ),
      ),
      ...journalEntries.map((entry) =>
        serverUpsert(
          databases,
          collections.journalEntries,
          entry.id,
          {
            companyId,
            entryNumber: entry.entryNumber,
            date: entry.date,
            description: entry.description,
            journalId: entry.journalId,
            journalCode: entry.journalCode,
            journal: entry.journal,
            numberingPeriod: entry.numberingPeriod,
            documentNumber: entry.documentNumber,
            sourceDocument: entry.sourceDocument,
            reference: entry.reference,
            attachmentName: entry.attachmentName,
            attachmentFileId: entry.attachmentFileId ?? null,
            financeOrigin: Boolean(entry.financeOrigin),
            reversalOf: entry.reversalOf ?? null,
            reversedBy: entry.reversedBy ?? null,
            operationId: entry.operationId ?? null,
            status: entry.status,
            linesJson: JSON.stringify(entry.lines),
          },
          permissions,
        ),
      ),
    ]);

    return NextResponse.json({
      ok: true,
      committed: accounts.length + dues.length + movements.length + journalEntries.length,
    });
  } catch (error) {
    console.error("Erro em POST /api/finance/commit:", error);
    const status = error instanceof AppwriteException && error.code === 401 ? 401 : 500;
    const message = error instanceof Error ? error.message : "Erro ao processar operação no servidor.";
    return NextResponse.json({ error: message }, { status });
  }
}
