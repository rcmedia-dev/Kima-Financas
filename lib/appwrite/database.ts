import { AppwriteException, ID, Permission, Query, Role, type Models } from "appwrite";
import { getAppwriteJwt } from "./auth";
import { getAppwriteBrowserServices } from "./client";
import { appwriteConfig } from "./config";
import type {
  AccountingJournal,
  AppSettings,
  CompanySnapshot,
  Contact,
  FinanceAccount,
  FinanceDue,
  FinanceMovement,
  JournalAccount,
  JournalEntry,
} from "@/types/finance";

export function buildDocumentPermissions(userId: string, teamId?: string): string[] {
  const perms = [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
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

async function listAllByCompany<T extends Models.Document>(
  collectionId: string,
  companyId: string,
): Promise<T[]> {
  const { databases } = getAppwriteBrowserServices();
  const results: T[] = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const page = await databases.listDocuments<T>({
      databaseId: appwriteConfig.databaseId,
      collectionId,
      queries: [
        Query.equal("companyId", companyId),
        Query.limit(limit),
        Query.offset(offset),
      ],
    });
    results.push(...page.documents);
    if (page.documents.length < limit) break;
    offset += limit;
  }

  return results;
}

function toSafeDocId(rawId?: string): string {
  if (rawId && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(rawId)) {
    return rawId;
  }
  return ID.unique();
}

async function upsertDocument<T extends Record<string, unknown>>(
  collectionId: string,
  documentId: string,
  data: T,
  userId: string,
  teamId?: string,
): Promise<string> {
  const { databases } = getAppwriteBrowserServices();
  const safeId = toSafeDocId(documentId);
  const permissions = buildDocumentPermissions(userId, teamId);
  try {
    await databases.updateDocument({
      databaseId: appwriteConfig.databaseId,
      collectionId,
      documentId: safeId,
      data,
      permissions,
    });
    return safeId;
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      const created = await databases.createDocument({
        databaseId: appwriteConfig.databaseId,
        collectionId,
        documentId: safeId,
        data,
        permissions,
      });
      return created.$id;
    }
    throw error;
  }
}

function serializeFinanceAccount(companyId: string, account: FinanceAccount) {
  return {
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
  };
}

function mapFinanceAccount(doc: Models.Document & Record<string, unknown>): FinanceAccount {
  return {
    id: doc.$id,
    name: String(doc.name ?? ""),
    detail: String(doc.detail ?? ""),
    balance: Number(doc.balance ?? 0),
    icon: String(doc.icon ?? "wallet"),
    tone: String(doc.tone ?? "blue"),
    kind: doc.kind === "Caixa" ? "Caixa" : "Banco",
    institution: String(doc.institution ?? ""),
    accountNumber: String(doc.accountNumber ?? ""),
    iban: String(doc.iban ?? ""),
    currency: "AOA",
    ledgerAccountCode: String(doc.ledgerAccountCode ?? ""),
    active: Boolean(doc.active ?? true),
    openingDate: String(doc.openingDate ?? ""),
  };
}

function serializeContact(companyId: string, contact: Contact) {
  return {
    companyId,
    name: contact.name,
    kind: contact.kind,
    entityType: contact.entityType,
    nif: contact.nif,
    email: contact.email,
    phone: contact.phone,
    contactPerson: contact.contactPerson,
    address: contact.address,
    city: contact.city,
    province: contact.province,
    country: contact.country,
    paymentTerms: contact.paymentTerms,
    creditLimit: contact.creditLimit,
    notes: contact.notes,
    customerAccountCode: contact.customerAccountCode,
    supplierAccountCode: contact.supplierAccountCode,
    nifHistory: contact.nifHistory,
    active: contact.active,
    createdAt: contact.createdAt,
  };
}

function mapContact(doc: Models.Document & Record<string, unknown>): Contact {
  return {
    id: doc.$id,
    name: String(doc.name ?? ""),
    kind: (doc.kind as Contact["kind"]) ?? "Cliente",
    entityType: (doc.entityType as Contact["entityType"]) ?? "Empresa",
    nif: String(doc.nif ?? ""),
    email: String(doc.email ?? ""),
    phone: String(doc.phone ?? ""),
    contactPerson: String(doc.contactPerson ?? ""),
    address: String(doc.address ?? ""),
    city: String(doc.city ?? ""),
    province: String(doc.province ?? ""),
    country: String(doc.country ?? "Angola"),
    paymentTerms: String(doc.paymentTerms ?? ""),
    creditLimit: typeof doc.creditLimit === "number" ? doc.creditLimit : null,
    notes: String(doc.notes ?? ""),
    customerAccountCode: String(doc.customerAccountCode ?? ""),
    supplierAccountCode: String(doc.supplierAccountCode ?? ""),
    nifHistory: Array.isArray(doc.nifHistory) ? doc.nifHistory.map(String) : [],
    active: Boolean(doc.active ?? true),
    createdAt: String(doc.createdAt ?? ""),
  };
}

function serializeJournal(companyId: string, diary: AccountingJournal) {
  return {
    companyId,
    code: diary.code,
    name: diary.name,
    description: diary.description,
    type: diary.type,
    defaultAccountCode: diary.defaultAccountCode,
    documentPrefix: diary.documentPrefix,
    numberingFrequency: diary.numberingFrequency,
    active: diary.active,
    manualAllowed: diary.manualAllowed,
    automaticAllowed: diary.automaticAllowed,
    isDefault: diary.isDefault,
  };
}

function mapJournal(doc: Models.Document & Record<string, unknown>): AccountingJournal {
  return {
    id: doc.$id,
    code: String(doc.code ?? ""),
    name: String(doc.name ?? ""),
    description: String(doc.description ?? ""),
    type: (doc.type as AccountingJournal["type"]) ?? "Geral",
    defaultAccountCode: String(doc.defaultAccountCode ?? ""),
    documentPrefix: String(doc.documentPrefix ?? ""),
    numberingFrequency: doc.numberingFrequency === "Mensal" ? "Mensal" : "Anual",
    active: Boolean(doc.active ?? true),
    manualAllowed: Boolean(doc.manualAllowed ?? true),
    automaticAllowed: Boolean(doc.automaticAllowed ?? true),
    isDefault: Boolean(doc.isDefault ?? false),
  };
}

function serializeFinanceDue(companyId: string, due: FinanceDue) {
  return {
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
  };
}

function mapFinanceDue(doc: Models.Document & Record<string, unknown>): FinanceDue {
  return {
    id: doc.$id,
    internalNumber: doc.internalNumber ? String(doc.internalNumber) : undefined,
    title: String(doc.title ?? ""),
    documentNumber: String(doc.documentNumber ?? ""),
    counterparty: String(doc.counterparty ?? ""),
    counterpartyId: doc.counterpartyId ? String(doc.counterpartyId) : undefined,
    counterpartyAccountCode: doc.counterpartyAccountCode ? String(doc.counterpartyAccountCode) : undefined,
    issueDate: String(doc.issueDate ?? ""),
    dueDate: String(doc.dueDate ?? ""),
    amount: Number(doc.amount ?? 0),
    paidAmount: Number(doc.paidAmount ?? 0),
    direction: doc.direction === "A pagar" ? "A pagar" : "A receber",
    status: (doc.status as FinanceDue["status"]) ?? "Pendente",
    counterAccountCode: String(doc.counterAccountCode ?? ""),
    journalEntryId: doc.journalEntryId ? String(doc.journalEntryId) : undefined,
    settlementAccountId: doc.settlementAccountId ? String(doc.settlementAccountId) : undefined,
    settledAt: doc.settledAt ? String(doc.settledAt) : undefined,
    operationId: doc.operationId ? String(doc.operationId) : undefined,
  };
}

function serializeFinanceMovement(companyId: string, movement: FinanceMovement) {
  return {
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
  };
}

function mapFinanceMovement(doc: Models.Document & Record<string, unknown>): FinanceMovement {
  return {
    id: doc.$id,
    accountId: String(doc.accountId ?? ""),
    date: String(doc.date ?? ""),
    description: String(doc.description ?? ""),
    type: (doc.type as FinanceMovement["type"]) ?? "Recebimento",
    direction: doc.direction === "Saída" ? "Saída" : "Entrada",
    amount: Number(doc.amount ?? 0),
    transferId: doc.transferId ? String(doc.transferId) : undefined,
    dueId: doc.dueId ? String(doc.dueId) : undefined,
    category: String(doc.category ?? ""),
    reference: String(doc.reference ?? ""),
    journalEntryId: doc.journalEntryId ? String(doc.journalEntryId) : undefined,
    reconciled: Boolean(doc.reconciled ?? false),
    operationId: doc.operationId ? String(doc.operationId) : undefined,
  };
}

function serializeJournalEntry(companyId: string, entry: JournalEntry) {
  return {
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
  };
}

function mapJournalEntry(doc: Models.Document & Record<string, unknown>): JournalEntry {
  const parsedLines = (() => {
    try {
      const raw = JSON.parse(String(doc.linesJson ?? "[]"));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  })();

  const base = {
    id: doc.$id,
    entryNumber: Number(doc.entryNumber ?? 0),
    date: String(doc.date ?? ""),
    description: String(doc.description ?? ""),
    journalId: String(doc.journalId ?? ""),
    journalCode: String(doc.journalCode ?? ""),
    journal: String(doc.journal ?? ""),
    numberingPeriod: String(doc.numberingPeriod ?? ""),
    documentNumber: String(doc.documentNumber ?? ""),
    sourceDocument: String(doc.sourceDocument ?? ""),
    reference: String(doc.reference ?? ""),
    attachmentName: String(doc.attachmentName ?? ""),
    attachmentFileId: doc.attachmentFileId ? String(doc.attachmentFileId) : undefined,
    financeOrigin: doc.financeOrigin ? Boolean(doc.financeOrigin) : undefined,
    reversalOf: doc.reversalOf ? String(doc.reversalOf) : undefined,
    reversedBy: doc.reversedBy ? String(doc.reversedBy) : undefined,
    operationId: doc.operationId ? String(doc.operationId) : undefined,
  };

  if (doc.status === "Rascunho") {
    return { ...base, status: "Rascunho", lines: parsedLines };
  }
  return { ...base, status: "Contabilizado", lines: parsedLines };
}

function serializeLedgerAccount(companyId: string, account: JournalAccount) {
  return {
    companyId,
    code: account.code,
    name: account.name,
    classCode: account.classCode,
    nature: account.nature,
    detail: account.detail,
    keywords: account.keywords,
    active: account.active,
    postingAllowed: account.postingAllowed,
  };
}

function mapLedgerAccount(doc: Models.Document & Record<string, unknown>): JournalAccount {
  return {
    code: String(doc.code ?? ""),
    name: String(doc.name ?? ""),
    classCode: String(doc.classCode ?? ""),
    nature: doc.nature === "Credora" ? "Credora" : "Devedora",
    detail: String(doc.detail ?? ""),
    keywords: Array.isArray(doc.keywords) ? doc.keywords.map(String) : [],
    active: Boolean(doc.active ?? true),
    postingAllowed: Boolean(doc.postingAllowed ?? true),
  };
}

export async function loadOrBootstrapCompany(
  userId: string,
  defaults: Omit<CompanySnapshot, "companyId">,
): Promise<CompanySnapshot> {
  const { databases, teams } = getAppwriteBrowserServices();
  const { databaseId, collections } = appwriteConfig;

  let existing = await databases.listDocuments<Models.Document & Record<string, unknown>>({
    databaseId,
    collectionId: collections.companies,
    queries: [Query.equal("ownerUserId", userId), Query.limit(1)],
  });

  if (existing.documents.length === 0) {
    try {
      const userTeams = await teams.list();
      const teamIds = userTeams.teams.map((team) => team.$id);
      if (teamIds.length > 0) {
        existing = await databases.listDocuments<Models.Document & Record<string, unknown>>({
          databaseId,
          collectionId: collections.companies,
          queries: [Query.equal("teamId", teamIds), Query.limit(1)],
        });
      }
    } catch (teamError) {
      console.error("Não foi possível verificar equipas do utilizador.", teamError);
    }
  }

  if (existing.documents.length > 0) {
    const companyDoc = existing.documents[0];
    const companyId = companyDoc.$id;
    let settings = defaults.settings;
    try {
      const parsed = JSON.parse(String(companyDoc.settingsJson ?? "{}"));
      if (parsed && typeof parsed === "object") {
        settings = {
          ...defaults.settings,
          ...parsed,
          company: { ...defaults.settings.company, ...(parsed.company ?? {}) },
          accounting: { ...defaults.settings.accounting, ...(parsed.accounting ?? {}) },
          preferences: { ...defaults.settings.preferences, ...(parsed.preferences ?? {}) },
        };
      }
    } catch {
      settings = defaults.settings;
    }

    const [accountDocs, contactDocs, journalDocs, dueDocs, movementDocs, entryDocs, ledgerDocs] = await Promise.all([
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.financeAccounts, companyId),
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.contacts, companyId),
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.journals, companyId),
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.financeDues, companyId),
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.financeMovements, companyId),
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.journalEntries, companyId),
      listAllByCompany<Models.Document & Record<string, unknown>>(collections.ledgerAccounts, companyId),
    ]);

    const teamId = companyDoc.teamId ? String(companyDoc.teamId) : undefined;
    let ledgerAccounts = ledgerDocs.map(mapLedgerAccount);
    if (ledgerAccounts.length === 0 && defaults.ledgerAccounts.length > 0) {
      await Promise.all(
        defaults.ledgerAccounts.map((acc) => upsertLedgerAccount(companyId, userId, acc, teamId)),
      );
      ledgerAccounts = defaults.ledgerAccounts;
    }

    return {
      companyId,
      teamId,
      settings,
      financeAccounts: accountDocs.map(mapFinanceAccount),
      contacts: contactDocs.map(mapContact),
      diaries: journalDocs.map(mapJournal),
      financeDues: dueDocs.map(mapFinanceDue),
      financeMovements: movementDocs.map(mapFinanceMovement),
      journalEntries: entryDocs.map(mapJournalEntry),
      ledgerAccounts,
    };
  }

  const companyDoc = await databases.createDocument({
    databaseId,
    collectionId: collections.companies,
    documentId: ID.unique(),
    data: {
      ownerUserId: userId,
      name: defaults.settings.company.name,
      nif: defaults.settings.company.nif,
      phone: defaults.settings.company.phone,
      email: defaults.settings.company.email,
      address: defaults.settings.company.address,
      province: defaults.settings.company.province,
      country: defaults.settings.company.country,
      settingsJson: JSON.stringify(defaults.settings),
    },
    permissions: buildDocumentPermissions(userId),
  });

  const companyId = companyDoc.$id;
  const prefix = companyId.slice(0, 8);
  const seededDiaries = defaults.diaries.map((diary) => ({
    ...diary,
    id: `${prefix}-${diary.id}`.slice(0, 36),
  }));
  const seededAccounts = defaults.financeAccounts.map((account) => ({
    ...account,
    id: `${prefix}-${account.id}`.slice(0, 36),
  }));

  await Promise.all([
    ...seededDiaries.map((diary) => upsertJournal(companyId, userId, diary)),
    ...seededAccounts.map((account) => upsertFinanceAccount(companyId, userId, account)),
    ...defaults.ledgerAccounts.map((account) => upsertLedgerAccount(companyId, userId, account)),
  ]);

  return {
    companyId,
    settings: defaults.settings,
    financeAccounts: seededAccounts,
    contacts: [],
    diaries: seededDiaries,
    financeDues: [],
    financeMovements: [],
    journalEntries: [],
    ledgerAccounts: defaults.ledgerAccounts,
  };
}

export async function saveCompanySettings(companyId: string, settings: AppSettings) {
  const { databases } = getAppwriteBrowserServices();
  await databases.updateDocument({
    databaseId: appwriteConfig.databaseId,
    collectionId: appwriteConfig.collections.companies,
    documentId: companyId,
    data: {
      name: settings.company.name,
      nif: settings.company.nif,
      phone: settings.company.phone,
      email: settings.company.email,
      address: settings.company.address,
      province: settings.company.province,
      country: settings.company.country,
      settingsJson: JSON.stringify(settings),
    },
  });
}

export function upsertFinanceAccount(companyId: string, userId: string, account: FinanceAccount, teamId?: string) {
  return upsertDocument(
    appwriteConfig.collections.financeAccounts,
    account.id,
    serializeFinanceAccount(companyId, account),
    userId,
    teamId,
  );
}

export function upsertContact(companyId: string, userId: string, contact: Contact, teamId?: string) {
  return upsertDocument(
    appwriteConfig.collections.contacts,
    contact.id,
    serializeContact(companyId, contact),
    userId,
    teamId,
  );
}

export function upsertJournal(companyId: string, userId: string, diary: AccountingJournal, teamId?: string) {
  return upsertDocument(
    appwriteConfig.collections.journals,
    diary.id,
    serializeJournal(companyId, diary),
    userId,
    teamId,
  );
}

export function upsertFinanceDue(companyId: string, userId: string, due: FinanceDue, teamId?: string) {
  return upsertDocument(
    appwriteConfig.collections.financeDues,
    due.id,
    serializeFinanceDue(companyId, due),
    userId,
    teamId,
  );
}

export function upsertFinanceMovement(companyId: string, userId: string, movement: FinanceMovement, teamId?: string) {
  return upsertDocument(
    appwriteConfig.collections.financeMovements,
    movement.id,
    serializeFinanceMovement(companyId, movement),
    userId,
    teamId,
  );
}

export function upsertJournalEntry(companyId: string, userId: string, entry: JournalEntry, teamId?: string) {
  return upsertDocument(
    appwriteConfig.collections.journalEntries,
    entry.id,
    serializeJournalEntry(companyId, entry),
    userId,
    teamId,
  );
}

export function upsertLedgerAccount(companyId: string, userId: string, account: JournalAccount, teamId?: string) {
  const safeCode = account.code.replace(/[^a-zA-Z0-9._-]/g, "_");
  const docId = `${companyId.slice(0, 8)}-pgc-${safeCode}`.slice(0, 36);
  return upsertDocument(
    appwriteConfig.collections.ledgerAccounts,
    docId,
    serializeLedgerAccount(companyId, account),
    userId,
    teamId,
  );
}

export async function commitFinanceBatch(
  companyId: string,
  batch: {
    operationId?: string;
    accounts?: FinanceAccount[];
    dues?: FinanceDue[];
    movements?: FinanceMovement[];
    journalEntries?: JournalEntry[];
  },
) {
  const jwt = await getAppwriteJwt();
  const response = await fetch("/api/finance/commit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify({
      companyId,
      ...batch,
    }),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Não foi possível validar e gravar a operação no servidor.");
  }
}
