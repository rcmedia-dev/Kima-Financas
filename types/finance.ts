export type FinanceAccount = {
  id: string;
  name: string;
  detail: string;
  balance: number;
  icon: string;
  tone: string;
  kind: "Banco" | "Caixa";
  institution: string;
  accountNumber: string;
  iban: string;
  currency: "AOA";
  ledgerAccountCode: string;
  active: boolean;
  openingDate: string;
};

export type FinanceDue = {
  id: string;
  internalNumber?: string;
  title: string;
  documentNumber: string;
  counterparty: string;
  counterpartyId?: string;
  counterpartyAccountCode?: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  direction: "A pagar" | "A receber";
  status: "Pendente" | "Parcialmente pago" | "Liquidado";
  counterAccountCode: string;
  journalEntryId?: string;
  settlementAccountId?: string;
  settledAt?: string;
  operationId?: string;
};

export type ContactKind = "Cliente" | "Fornecedor" | "Ambos";
export type ContactEntityType = "Empresa" | "Particular";

export type Contact = {
  id: string;
  name: string;
  kind: ContactKind;
  entityType: ContactEntityType;
  nif: string;
  email: string;
  phone: string;
  contactPerson: string;
  address: string;
  city: string;
  province: string;
  country: string;
  paymentTerms: string;
  creditLimit: number | null;
  notes: string;
  customerAccountCode: string;
  supplierAccountCode: string;
  nifHistory: string[];
  active: boolean;
  createdAt: string;
};

export type ContactDraft = Omit<Contact, "id" | "active" | "createdAt" | "nifHistory">;

export type AppSettings = {
  company: {
    name: string;
    nif: string;
    phone: string;
    email: string;
    address: string;
    province: string;
    country: string;
  };
  accounting: {
    fiscalYear: string;
    exerciseStart: string;
    exerciseEnd: string;
    accountingPlan: "PGC Angola";
    taxRegime: "Regime geral";
    baseCurrency: "AOA";
    lockClosedPeriod: boolean;
    closedPeriods: string[];
    requireApproval: boolean;
  };
  preferences: {
    language: "Português (Angola)";
    dateFormat: "DD/MM/AAAA";
    emailNotifications: boolean;
    balanceAlerts: boolean;
  };
};

export type DemoAccountant = {
  id: string;
  name: string;
  email: string;
  role: "Contabilista";
  createdAt: string;
};

export type DemoAccountantDraft = Pick<DemoAccountant, "name" | "email">;

export type FinanceMovement = {
  id: string;
  accountId: string;
  date: string;
  description: string;
  type: "Saldo inicial" | "Transferência" | "Pagamento" | "Recebimento";
  direction: "Entrada" | "Saída";
  amount: number;
  transferId?: string;
  dueId?: string;
  category: string;
  reference: string;
  journalEntryId?: string;
  reconciled: boolean;
  operationId?: string;
};

export type JournalLineFields = {
  id: string;
  accountCode: string;
  description?: string;
  costCenter?: string;
  counterparty?: string;
};

export type DraftJournalLine = JournalLineFields & {
  debit: string;
  credit: string;
};

export type PostedJournalLine = JournalLineFields & {
  debit: number;
  credit: number;
};

export type JournalEntryFields = {
  id: string;
  entryNumber: number;
  date: string;
  description: string;
  journalId: string;
  journalCode: string;
  journal: string;
  numberingPeriod: string;
  documentNumber: string;
  sourceDocument: string;
  reference: string;
  attachmentName: string;
  attachmentFileId?: string;
  financeOrigin?: boolean;
  reversalOf?: string;
  reversedBy?: string;
  operationId?: string;
};

export type DraftJournalEntry = JournalEntryFields & {
  status: "Rascunho";
  lines: DraftJournalLine[];
};

export type PostedJournalEntry = JournalEntryFields & {
  status: "Contabilizado";
  lines: PostedJournalLine[];
};

export type JournalEntry = DraftJournalEntry | PostedJournalEntry;

export type JournalEntryPayload =
  | { status: "Rascunho"; date: string; description: string; journalId: string; sourceDocument: string; reference: string; attachmentName: string; attachmentFileId?: string; lines: DraftJournalLine[] }
  | { status: "Contabilizado"; date: string; description: string; journalId: string; sourceDocument: string; reference: string; attachmentName: string; attachmentFileId?: string; lines: PostedJournalLine[] };

export type JournalAccount = {
  code: string;
  name: string;
  classCode: string;
  nature: "Devedora" | "Credora";
  detail: string;
  keywords: string[];
  active: boolean;
  postingAllowed: boolean;
};

export type JournalType = "Geral" | "Caixa" | "Bancos" | "Compras" | "Vendas" | "Personalizado";

export type AccountingJournal = {
  id: string;
  code: string;
  name: string;
  description: string;
  type: JournalType;
  defaultAccountCode: string;
  documentPrefix: string;
  numberingFrequency: "Anual" | "Mensal";
  active: boolean;
  manualAllowed: boolean;
  automaticAllowed: boolean;
  isDefault: boolean;
};

export type AccountingJournalPayload = Omit<AccountingJournal, "id" | "isDefault">;

export type CompanySnapshot = {
  companyId: string;
  teamId?: string;
  settings: AppSettings;
  financeAccounts: FinanceAccount[];
  contacts: Contact[];
  diaries: AccountingJournal[];
  financeDues: FinanceDue[];
  financeMovements: FinanceMovement[];
  journalEntries: JournalEntry[];
  ledgerAccounts: JournalAccount[];
};
