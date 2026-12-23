"use client";

import { Fragment, createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  APP_PAGE_ROUTES,
  getAccountingViewFromSegments,
  getAppPageFromSegments,
  getAppPageRoute,
  getConfigurationIdFromSegments,
  getContactIdentifierFromSegments,
  getContactProfileRoute,
  getContactTabFromSegments,
  getFinanceViewFromSegments,
  getReportIdFromSegments,
  ACCOUNTING_VIEW_ROUTES,
  FINANCE_VIEW_ROUTES,
  type ConfigurationRouteId,
  type AccountingView,
  type AppPage,
  type ContactProfileTab,
  type FinanceView,
  type ReportRouteId,
} from "@/lib/app-routes";
import { getAppwriteJwt, getCachedSession, getCurrentSession, signOutCurrentSession, type AppSession } from "@/lib/appwrite/auth";
import { ensureCompanyTeam, listCompanyTeamMembers, removeCompanyMember, type TeamMember } from "@/lib/appwrite/teams";
import { deleteAttachment, getAttachmentViewUrl, uploadAttachment } from "@/lib/appwrite/storage";
import {
  commitFinanceBatch,
  loadOrBootstrapCompany,
  saveCompanySettings,
  upsertContact,
  upsertJournal,
  upsertLedgerAccount,
} from "@/lib/appwrite/database";

type IconName =
  | "grid"
  | "arrows"
  | "book"
  | "wallet"
  | "chart"
  | "users"
  | "settings"
  | "help"
  | "search"
  | "bell"
  | "chevron"
  | "plus"
  | "download"
  | "calendar"
  | "arrow-up"
  | "arrow-down"
  | "more"
  | "filter"
  | "bank"
  | "receipt"
  | "close"
  | "check"
  | "logout";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    arrows: <><path d="M7 7h13l-3-3" /><path d="m20 7-3 3" /><path d="M17 17H4l3 3" /><path d="m4 17 3-3" /></>,
    book: <><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5A2.5 2.5 0 0 0 5 21.5z" /><path d="M5 4.5v17M9 6h7M9 10h7" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2.5" /><path d="M3 9h18M16 14h.01M7 5V3h11" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m7 14 4-4 3 2 6-7" /><path d="M16 5h4v4" /></>,
    users: <><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20" /><circle cx="9.5" cy="7" r="3.5" /><path d="M17 11a3.5 3.5 0 0 0 0-7M21 20v-1.5a4 4 0 0 0-3-3.87" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.1 1.9-1.7 2.9-2.2-.5a7.7 7.7 0 0 1-1.7 1l-.5 2.1h-3.4l-.5-2.1a7.7 7.7 0 0 1-1.7-1l-2.2.5-1.7-2.9 1.1-1.9a7.4 7.4 0 0 1 0-2l-1.1-1.9 1.7-2.9 2.2.5a7.7 7.7 0 0 1 1.7-1l.5-2.1h3.4l.5 2.1a7.7 7.7 0 0 1 1.7 1l2.2-.5 1.7 2.9-1.1 1.9a7.4 7.4 0 0 1 0 2Z" transform="translate(-1 -1) scale(.96)" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.5 1.5c-1.1 1.2-2.1 1.5-2.1 3" /><path d="M12 17h.01" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 17v3h16v-3" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    "arrow-up": <><path d="M12 19V5m0 0L6 11m6-6 6 6" /></>,
    "arrow-down": <><path d="M12 5v14m0 0 6-6m-6 6-6-6" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4" /><circle cx="8" cy="6" r="1.5" fill="currentColor" /><circle cx="15" cy="12" r="1.5" fill="currentColor" /></>,
    bank: <><path d="m3 9 9-6 9 6M4 10h16M6 10v9m4-9v9m4-9v9m4-9v9M3 21h18" /></>,
    receipt: <><path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" /><path d="M8 8h8M8 12h8M8 16h4" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    logout: <><path d="m10 17 5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

type FinanceAccount = {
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

type FinanceDue = {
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

type ContactKind = "Cliente" | "Fornecedor" | "Ambos";
type ContactEntityType = "Empresa" | "Particular";

type Contact = {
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

type ContactDraft = Omit<Contact, "id" | "active" | "createdAt" | "nifHistory">;

type AppSettings = {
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

type DemoAccountant = {
  id: string;
  name: string;
  email: string;
  role: "Contabilista";
  createdAt: string;
};

type DemoAccountantDraft = Pick<DemoAccountant, "name" | "email">;

type ConfigurationOption = {
  id: ConfigurationRouteId;
  group: "Empresa" | "Contabilidade" | "Financeiro" | "Acessos" | "Preferências";
  title: string;
  description: string;
  icon: IconName;
};

type FinanceMovement = {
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

type JournalLineFields = {
  id: string;
  accountCode: string;
  description?: string;
  costCenter?: string;
  counterparty?: string;
};

type DraftJournalLine = JournalLineFields & {
  debit: string;
  credit: string;
};

type PostedJournalLine = JournalLineFields & {
  debit: number;
  credit: number;
};

type JournalEntryFields = {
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

type DraftJournalEntry = JournalEntryFields & {
  status: "Rascunho";
  lines: DraftJournalLine[];
};

type PostedJournalEntry = JournalEntryFields & {
  status: "Contabilizado";
  lines: PostedJournalLine[];
};

type JournalEntry = DraftJournalEntry | PostedJournalEntry;

type JournalEntryPayload =
  | { status: "Rascunho"; date: string; description: string; journalId: string; sourceDocument: string; reference: string; attachmentName: string; attachmentFileId?: string; lines: DraftJournalLine[] }
  | { status: "Contabilizado"; date: string; description: string; journalId: string; sourceDocument: string; reference: string; attachmentName: string; attachmentFileId?: string; lines: PostedJournalLine[] };

type JournalAccount = {
  code: string;
  name: string;
  classCode: string;
  nature: "Devedora" | "Credora";
  detail: string;
  keywords: string[];
  active: boolean;
  postingAllowed: boolean;
};

type JournalType = "Geral" | "Caixa" | "Bancos" | "Compras" | "Vendas" | "Personalizado";

type AccountingJournal = {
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

type AccountingJournalPayload = Omit<AccountingJournal, "id" | "isDefault">;

type JournalTemplate = {
  id: string;
  name: string;
  description: string;
  journalCode: string;
  lines: { accountCode: string; side: "debit" | "credit" }[];
};

const accountClasses = [
  { code: "1", name: "Meios fixos e investimentos" },
  { code: "2", name: "Existências" },
  { code: "3", name: "Terceiros" },
  { code: "4", name: "Meios monetários" },
  { code: "5", name: "Capital e reservas" },
  { code: "6", name: "Proveitos por natureza" },
  { code: "7", name: "Custos por natureza" },
  { code: "8", name: "Resultados" },
];

const initialJournalAccounts: JournalAccount[] = [
  { code: "1.1", name: "Imobilizações corpóreas", classCode: "1", nature: "Devedora", detail: "Ativo", keywords: ["imobilização", "equipamento", "ativo"], active: true, postingAllowed: true },
  { code: "2.1", name: "Mercadorias", classCode: "2", nature: "Devedora", detail: "Existências", keywords: ["mercadoria", "compra", "existência"], active: true, postingAllowed: true },
  { code: "3.1", name: "Clientes", classCode: "3", nature: "Devedora", detail: "Clientes", keywords: ["cliente", "recebimento", "venda"], active: true, postingAllowed: true },
  { code: "3.2", name: "Fornecedores", classCode: "3", nature: "Credora", detail: "Fornecedores", keywords: ["fornecedor", "pagamento", "compra"], active: true, postingAllowed: true },
  { code: "3.3", name: "Estado e impostos", classCode: "3", nature: "Credora", detail: "Impostos", keywords: ["imposto", "iva", "estado", "fiscal"], active: true, postingAllowed: true },
  { code: "4.1", name: "Depósitos à ordem · Banco BFA", classCode: "4", nature: "Devedora", detail: "Banco", keywords: ["banco", "bfa", "depósito", "transferência"], active: true, postingAllowed: true },
  { code: "4.2", name: "Caixa", classCode: "4", nature: "Devedora", detail: "Caixa", keywords: ["caixa", "numerário", "dinheiro"], active: true, postingAllowed: true },
  { code: "4.3", name: "Depósitos à ordem · Banco BIC", classCode: "4", nature: "Devedora", detail: "Banco", keywords: ["banco", "bic", "depósito", "transferência"], active: true, postingAllowed: true },
  { code: "5.1", name: "Capital social", classCode: "5", nature: "Credora", detail: "Capital", keywords: ["capital", "aporte", "sócio"], active: true, postingAllowed: true },
  { code: "6.1", name: "Vendas e prestação de serviços", classCode: "6", nature: "Credora", detail: "Receitas", keywords: ["venda", "receita", "serviço", "proveito"], active: true, postingAllowed: true },
  { code: "7.1", name: "Água e energia", classCode: "7", nature: "Devedora", detail: "Despesas", keywords: ["água", "energia", "ende", "despesa"], active: true, postingAllowed: true },
  { code: "7.2", name: "Internet e telecomunicações", classCode: "7", nature: "Devedora", detail: "Despesas", keywords: ["internet", "telecomunicações", "telefone"], active: true, postingAllowed: true },
  { code: "7.3", name: "Material de escritório", classCode: "7", nature: "Devedora", detail: "Despesas", keywords: ["material", "escritório", "papel"], active: true, postingAllowed: true },
  { code: "7.4", name: "Renda e instalações", classCode: "7", nature: "Devedora", detail: "Despesas", keywords: ["renda", "aluguer", "instalação"], active: true, postingAllowed: true },
  { code: "7.5", name: "Salários e remunerações", classCode: "7", nature: "Devedora", detail: "Despesas", keywords: ["salário", "remuneração", "pessoal"], active: true, postingAllowed: true },
];

const LedgerAccountsContext = createContext<JournalAccount[]>(initialJournalAccounts);

function getThirdPartyAccountOptions(kind: "Cliente" | "Fornecedor", accounts: JournalAccount[] = initialJournalAccounts) {
  const term = kind === "Cliente" ? "cliente" : "fornecedor";
  return accounts.filter((account) => account.active
    && account.postingAllowed
    && account.classCode === "3"
    && normalizeSearchText(`${account.code} ${account.name} ${account.keywords.join(" ")}`).includes(term));
}

function isValidThirdPartyAccount(code: string, kind: "Cliente" | "Fornecedor", accounts: JournalAccount[] = initialJournalAccounts) {
  return getThirdPartyAccountOptions(kind, accounts).some((account) => account.code === code);
}

const initialJournals: AccountingJournal[] = [
  { id: "journal-general", code: "GERAL", name: "Diário geral", description: "Operações contabilísticas gerais.", type: "Geral", defaultAccountCode: "", documentPrefix: "GERAL", numberingFrequency: "Anual", active: true, manualAllowed: true, automaticAllowed: true, isDefault: true },
  { id: "journal-cash", code: "CX", name: "Diário de caixa", description: "Recebimentos e pagamentos em caixa.", type: "Caixa", defaultAccountCode: "4.2", documentPrefix: "CX", numberingFrequency: "Anual", active: true, manualAllowed: true, automaticAllowed: true, isDefault: true },
  { id: "journal-bank", code: "BNC", name: "Diário de bancos", description: "Movimentos bancários.", type: "Bancos", defaultAccountCode: "4.1", documentPrefix: "BNC", numberingFrequency: "Anual", active: true, manualAllowed: true, automaticAllowed: true, isDefault: true },
  { id: "journal-purchase", code: "CMP", name: "Diário de compras", description: "Compras e documentos de fornecedores.", type: "Compras", defaultAccountCode: "3.2", documentPrefix: "CMP", numberingFrequency: "Anual", active: true, manualAllowed: true, automaticAllowed: true, isDefault: true },
  { id: "journal-sales", code: "VND", name: "Diário de vendas", description: "Vendas e documentos de clientes.", type: "Vendas", defaultAccountCode: "6.1", documentPrefix: "VND", numberingFrequency: "Anual", active: true, manualAllowed: true, automaticAllowed: true, isDefault: true },
  { id: "journal-other", code: "ODV", name: "Operações diversas", description: "Salários, amortizações, regularizações e outros.", type: "Personalizado", defaultAccountCode: "", documentPrefix: "ODV", numberingFrequency: "Anual", active: true, manualAllowed: true, automaticAllowed: true, isDefault: true },
];

const initialJournalEntries: JournalEntry[] = [
  { id: "entry-1", entryNumber: 1, date: "2026-12-01", description: "Abertura do exercício", journalId: "journal-general", journalCode: "GERAL", journal: "Diário geral", numberingPeriod: "2026", documentNumber: "GERAL/2026/0001", sourceDocument: "", reference: "", attachmentName: "", status: "Contabilizado", lines: [{ id: "entry-1-line-1", accountCode: "4.1", debit: 5086450, credit: 0 }, { id: "entry-1-line-2", accountCode: "4.3", debit: 1496500, credit: 0 }, { id: "entry-1-line-3", accountCode: "4.2", debit: 300000, credit: 0 }, { id: "entry-1-line-4", accountCode: "5.1", debit: 0, credit: 6882950 }] },
  { id: "entry-2", entryNumber: 1, date: "2026-12-04", description: "Fatura FT 2024-087 · Projeto Kwanza", journalId: "journal-sales", journalCode: "VND", journal: "Diário de vendas", numberingPeriod: "2026", documentNumber: "VND/2026/0001", sourceDocument: "FT 2024-087", reference: "FT 2024-087", attachmentName: "", financeOrigin: true, status: "Contabilizado", lines: [{ id: "entry-2-line-1", accountCode: "3.1", debit: 1250000, credit: 0 }, { id: "entry-2-line-2", accountCode: "6.1", debit: 0, credit: 1250000 }] },
  { id: "entry-3", entryNumber: 1, date: "2026-12-09", description: "Pagamento da fatura de energia · ENDE", journalId: "journal-purchase", journalCode: "CMP", journal: "Diário de compras", numberingPeriod: "2026", documentNumber: "CMP/2026/0001", sourceDocument: "FR ENDE-12/26", reference: "FR ENDE-12/26", attachmentName: "", financeOrigin: true, status: "Contabilizado", lines: [{ id: "entry-3-line-1", accountCode: "7.1", debit: 86450, credit: 0 }, { id: "entry-3-line-2", accountCode: "4.1", debit: 0, credit: 86450 }] },
  { id: "entry-4", entryNumber: 2, date: "2026-12-05", description: "Fatura de telecomunicações · Unitel", journalId: "journal-purchase", journalCode: "CMP", journal: "Diário de compras", numberingPeriod: "2026", documentNumber: "CMP/2026/0002", sourceDocument: "FR 002/2026", reference: "FR 002/2026", attachmentName: "", status: "Contabilizado", lines: [{ id: "entry-4-line-1", accountCode: "7.2", debit: 89500, credit: 0 }, { id: "entry-4-line-2", accountCode: "3.2", debit: 0, credit: 89500 }] },
  { id: "entry-5", entryNumber: 3, date: "2026-12-08", description: "Fatura de mercadorias · Armazéns Kero", journalId: "journal-purchase", journalCode: "CMP", journal: "Diário de compras", numberingPeriod: "2026", documentNumber: "CMP/2026/0003", sourceDocument: "FR 003/2026", reference: "FR 003/2026", attachmentName: "", status: "Contabilizado", lines: [{ id: "entry-5-line-1", accountCode: "2.1", debit: 175000, credit: 0 }, { id: "entry-5-line-2", accountCode: "3.2", debit: 0, credit: 175000 }] },
  { id: "entry-6", entryNumber: 2, date: "2026-12-05", description: "Fatura FT 2024-086 · Consultoria BFA", journalId: "journal-sales", journalCode: "VND", journal: "Diário de vendas", numberingPeriod: "2026", documentNumber: "VND/2026/0002", sourceDocument: "FT 2024-086", reference: "FT 2024-086", attachmentName: "", financeOrigin: true, status: "Contabilizado", lines: [{ id: "entry-6-line-1", accountCode: "3.1", debit: 380000, credit: 0 }, { id: "entry-6-line-2", accountCode: "6.1", debit: 0, credit: 380000 }] },
  { id: "entry-7", entryNumber: 1, date: "2026-12-09", description: "Recebimento FT 2024-087 · Projeto Kwanza", journalId: "journal-bank", journalCode: "BNC", journal: "Diário de bancos", numberingPeriod: "2026", documentNumber: "BNC/2026/0001", sourceDocument: "FT 2024-087", reference: "FT 2024-087", attachmentName: "", financeOrigin: true, status: "Contabilizado", lines: [{ id: "entry-7-line-1", accountCode: "4.1", debit: 1250000, credit: 0 }, { id: "entry-7-line-2", accountCode: "3.1", debit: 0, credit: 1250000 }] },
  { id: "entry-8", entryNumber: 2, date: "2026-12-08", description: "Recebimento FT 2024-086 · Consultoria BFA", journalId: "journal-bank", journalCode: "BNC", journal: "Diário de bancos", numberingPeriod: "2026", documentNumber: "BNC/2026/0002", sourceDocument: "FT 2024-086", reference: "FT 2024-086", attachmentName: "", financeOrigin: true, status: "Contabilizado", lines: [{ id: "entry-8-line-1", accountCode: "4.3", debit: 380000, credit: 0 }, { id: "entry-8-line-2", accountCode: "3.1", debit: 0, credit: 380000 }] },
];

const journalTemplates: JournalTemplate[] = [
  { id: "rent-payment", name: "Pagamento de renda", description: "Pagamento de renda", journalCode: "BNC", lines: [{ accountCode: "7.4", side: "debit" }, { accountCode: "4.1", side: "credit" }] },
  { id: "cash-sale", name: "Venda de mercadorias a pronto pagamento", description: "Venda de mercadorias a pronto pagamento", journalCode: "VND", lines: [{ accountCode: "4.1", side: "debit" }, { accountCode: "6.1", side: "credit" }] },
  { id: "salary-payment", name: "Pagamento de salários", description: "Pagamento de salários", journalCode: "ODV", lines: [{ accountCode: "7.5", side: "debit" }, { accountCode: "4.1", side: "credit" }] },
  { id: "bank-transfer", name: "Transferência bancária", description: "Transferência entre contas bancárias", journalCode: "BNC", lines: [{ accountCode: "4.1", side: "debit" }, { accountCode: "4.3", side: "credit" }] },
];

const initialFinanceAccounts: FinanceAccount[] = [
  { id: "finance-bfa", name: "Banco BFA", detail: "Conta à ordem · •••• 4821", balance: 6250000, icon: "BFA", tone: "bank-blue", kind: "Banco", institution: "Banco BFA", accountNumber: "4821", iban: "", currency: "AOA", ledgerAccountCode: "4.1", active: true, openingDate: "2026-12-01" },
  { id: "finance-bic", name: "Banco BIC", detail: "Conta empresarial · •••• 1093", balance: 1876500, icon: "BIC", tone: "bank-orange", kind: "Banco", institution: "Banco BIC", accountNumber: "1093", iban: "", currency: "AOA", ledgerAccountCode: "4.3", active: true, openingDate: "2026-12-01" },
  { id: "finance-cash", name: "Caixa geral", detail: "Numerário em caixa", balance: 300000, icon: "AOA", tone: "bank-green", kind: "Caixa", institution: "", accountNumber: "", iban: "", currency: "AOA", ledgerAccountCode: "4.2", active: true, openingDate: "2026-12-01" },
];

const initialSettings: AppSettings = {
  company: {
    name: "Kima Solutions, Lda.",
    nif: "5000000000",
    phone: "+244 923 000 000",
    email: "financeiro@kima.example",
    address: "Talatona, Avenida 21 de Janeiro",
    province: "Luanda",
    country: "Angola",
  },
  accounting: {
    fiscalYear: "2026",
    exerciseStart: "2026-01-01",
    exerciseEnd: "2026-12-31",
    accountingPlan: "PGC Angola",
    taxRegime: "Regime geral",
    baseCurrency: "AOA",
    lockClosedPeriod: true,
    closedPeriods: ["2026-11"],
    requireApproval: false,
  },
  preferences: {
    language: "Português (Angola)",
    dateFormat: "DD/MM/AAAA",
    emailNotifications: true,
    balanceAlerts: true,
  },
};

function useEscapeKey(onClose: () => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);
}

function getHighestSequence(items: { id: string }[], prefix: string) {
  return items.reduce((highest, item) => {
    const markerIndex = item.id.indexOf(prefix);
    if (markerIndex === -1) return highest;
    const sequence = Number(item.id.slice(markerIndex + prefix.length));
    return Number.isFinite(sequence) ? Math.max(highest, sequence) : highest;
  }, 0);
}

const configurationCatalog: ConfigurationOption[] = [
  { id: "empresa", group: "Empresa", title: "Dados da empresa", description: "Nome, NIF, endereço e contactos.", icon: "users" },
  { id: "exercicios", group: "Empresa", title: "Exercícios e períodos", description: "Exercício ativo e bloqueios contabilísticos.", icon: "calendar" },
  { id: "equipa-acessos", group: "Acessos", title: "Equipa e acessos", description: "Gerir contabilistas e convites da empresa via Appwrite Teams.", icon: "users" },
  { id: "plano-de-contas", group: "Contabilidade", title: "Plano de contas", description: "Consultar as contas PGC disponíveis nos lançamentos.", icon: "book" },
  { id: "diarios", group: "Contabilidade", title: "Diários", description: "Criar e configurar diários contabilísticos.", icon: "receipt" },
  { id: "contas-financeiras", group: "Financeiro", title: "Contas financeiras", description: "Caixa e contas bancárias da empresa.", icon: "wallet" },
  { id: "preferencias", group: "Preferências", title: "Preferências", description: "Idioma, formato de datas e alertas.", icon: "settings" },
];

type ContactSeed = Pick<Contact, "id" | "name" | "kind" | "nif" | "email" | "phone" | "contactPerson" | "address" | "city" | "active" | "createdAt">;

const initialContactSeeds: ContactSeed[] = [
  { id: "contact-kifica", name: "Imobiliária Kifica", kind: "Fornecedor", nif: "5412345601", email: "contas@kifica.example", phone: "+244 923 000 101", contactPerson: "Marta Afonso", address: "Rua da Missão, 18", city: "Luanda", active: true, createdAt: "2025-01-10" },
  { id: "contact-horizonte", name: "Grupo Horizonte", kind: "Cliente", nif: "5412345602", email: "financeiro@horizonte.example", phone: "+244 923 000 102", contactPerson: "Paulo Manuel", address: "Talatona", city: "Luanda", active: true, createdAt: "2025-02-14" },
  { id: "contact-unitel", name: "Unitel Empresas", kind: "Fornecedor", nif: "5412345603", email: "empresas@unitel.example", phone: "+244 923 000 103", contactPerson: "Ana Pedro", address: "Maianga", city: "Luanda", active: true, createdAt: "2025-02-19" },
  { id: "contact-muxima", name: "Construções Muxima", kind: "Cliente", nif: "5412345604", email: "tesouraria@muxima.example", phone: "+244 923 000 104", contactPerson: "João Mateus", address: "Viana", city: "Luanda", active: true, createdAt: "2025-03-03" },
  { id: "contact-armazens-kero", name: "Armazéns Kero", kind: "Fornecedor", nif: "5412345605", email: "compras@armazenskero.example", phone: "+244 923 000 105", contactPerson: "Sara Miguel", address: "Cacuaco", city: "Luanda", active: true, createdAt: "2025-03-28" },
  { id: "contact-projecto-kwanza", name: "Projeto Kwanza", kind: "Cliente", nif: "5412345606", email: "admin@projetokwanza.example", phone: "+244 923 000 106", contactPerson: "Carlos Domingos", address: "Ingombota", city: "Luanda", active: true, createdAt: "2025-04-04" },
  { id: "contact-epal", name: "EPAL", kind: "Fornecedor", nif: "5412345607", email: "apoio@epal.example", phone: "+244 923 000 107", contactPerson: "Mário Costa", address: "Maianga", city: "Luanda", active: true, createdAt: "2025-04-18" },
  { id: "contact-consultoria-bfa", name: "Consultoria BFA", kind: "Cliente", nif: "5412345608", email: "financeiro@consultoriabfa.example", phone: "+244 923 000 108", contactPerson: "Isabel Paulo", address: "Ingombota", city: "Luanda", active: true, createdAt: "2025-05-09" },
  { id: "contact-africell", name: "Africell Angola", kind: "Ambos", nif: "5412345609", email: "empresas@africell.example", phone: "+244 923 000 109", contactPerson: "Rosa José", address: "Talatona", city: "Luanda", active: true, createdAt: "2025-05-17" },
  { id: "contact-kero-comercial", name: "Kero Comercial", kind: "Ambos", nif: "5412345610", email: "comercial@kero.example", phone: "+244 923 000 110", contactPerson: "Pedro Luís", address: "Viana", city: "Luanda", active: true, createdAt: "2025-06-02" },
];

const initialContacts: Contact[] = initialContactSeeds.map((contact) => ({
  ...contact,
  entityType: "Empresa",
  province: contact.city,
  country: "Angola",
  paymentTerms: "30 dias",
  creditLimit: contact.kind === "Fornecedor" ? null : 2500000,
  notes: "",
  customerAccountCode: contact.kind === "Fornecedor" ? "" : getThirdPartyAccountOptions("Cliente")[0]?.code ?? "",
  supplierAccountCode: contact.kind === "Cliente" ? "" : getThirdPartyAccountOptions("Fornecedor")[0]?.code ?? "",
  nifHistory: [],
}));

const initialFinanceDueSeeds: Omit<FinanceDue, "counterpartyAccountCode">[] = [
  { id: "due-invoice-087", title: "Fatura #2024-087", documentNumber: "FT 2024-087", counterparty: "Projeto Kwanza", counterpartyId: "contact-projecto-kwanza", issueDate: "2026-12-04", dueDate: "2026-12-09", amount: 1250000, paidAmount: 1250000, direction: "A receber", status: "Liquidado", counterAccountCode: "6.1", settlementAccountId: "finance-bfa", settledAt: "2026-12-09" },
  { id: "due-invoice-086", title: "Fatura #2024-086", documentNumber: "FT 2024-086", counterparty: "Consultoria BFA", counterpartyId: "contact-consultoria-bfa", issueDate: "2026-12-05", dueDate: "2026-12-08", amount: 380000, paidAmount: 380000, direction: "A receber", status: "Liquidado", counterAccountCode: "6.1", settlementAccountId: "finance-bic", settledAt: "2026-12-08" },
  { id: "due-rent", title: "Aluguer do escritório", documentNumber: "FR 001/2026", counterparty: "Imobiliária Kifica", counterpartyId: "contact-kifica", issueDate: "2026-12-01", dueDate: "2026-12-18", amount: 450000, paidAmount: 0, direction: "A pagar", status: "Pendente", counterAccountCode: "7.4" },
  { id: "due-invoice-089", title: "Fatura #2024-089", documentNumber: "FT 2024-089", counterparty: "Grupo Horizonte", counterpartyId: "contact-horizonte", issueDate: "2026-11-20", dueDate: "2026-12-20", amount: 780000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "6.1" },
  { id: "due-internet", title: "Serviços de internet", documentNumber: "FR 002/2026", counterparty: "Unitel Empresas", counterpartyId: "contact-unitel", issueDate: "2026-12-05", dueDate: "2026-12-24", amount: 89500, paidAmount: 0, direction: "A pagar", status: "Pendente", counterAccountCode: "7.2" },
  { id: "due-invoice-090", title: "Fatura #2024-090", documentNumber: "FT 2024-090", counterparty: "Construções Muxima", counterpartyId: "contact-muxima", issueDate: "2026-11-25", dueDate: "2026-12-26", amount: 420000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "6.1" },
  { id: "due-supplier", title: "Fatura de mercadorias", documentNumber: "FR 003/2026", counterparty: "Armazéns Kero", counterpartyId: "contact-armazens-kero", issueDate: "2026-12-08", dueDate: "2026-12-28", amount: 175000, paidAmount: 0, direction: "A pagar", status: "Pendente", counterAccountCode: "2.1" },
  { id: "due-invoice-091", title: "Fatura #2024-091", documentNumber: "FT 2024-091", counterparty: "Projeto Kwanza", counterpartyId: "contact-projecto-kwanza", issueDate: "2026-11-28", dueDate: "2026-12-28", amount: 310000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "6.1" },
  { id: "due-water", title: "Serviços de água", documentNumber: "FR 004/2026", counterparty: "EPAL", counterpartyId: "contact-epal", issueDate: "2026-12-02", dueDate: "2026-12-30", amount: 180500, paidAmount: 0, direction: "A pagar", status: "Pendente", counterAccountCode: "7.1" },
  { id: "due-invoice-092", title: "Fatura #2024-092", documentNumber: "FT 2024-092", counterparty: "Consultoria BFA", counterpartyId: "contact-consultoria-bfa", issueDate: "2026-12-01", dueDate: "2026-12-30", amount: 180000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "6.1" },
  { id: "due-invoice-093", title: "Fatura #2024-093", documentNumber: "FT 2024-093", counterparty: "Africell Angola", counterpartyId: "contact-africell", issueDate: "2026-12-04", dueDate: "2026-12-31", amount: 150000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "6.1" },
  { id: "due-invoice-094", title: "Fatura #2024-094", documentNumber: "FT 2024-094", counterparty: "Kero Comercial", counterpartyId: "contact-kero-comercial", issueDate: "2026-12-05", dueDate: "2027-01-03", amount: 100000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "6.1" },
];

function getFinanceDueNumberPrefix(direction: FinanceDue["direction"], issueDate: string) {
  return `${direction === "A receber" ? "REC" : "PAG"}-${issueDate.slice(0, 4)}-`;
}

function getNextFinanceDueInternalNumber(dues: FinanceDue[], direction: FinanceDue["direction"], issueDate: string) {
  const prefix = getFinanceDueNumberPrefix(direction, issueDate);
  const highestSequence = dues.reduce((highest, due) => {
    if (!due.internalNumber?.startsWith(prefix)) return highest;
    const sequence = Number(due.internalNumber.slice(prefix.length));
    return Number.isInteger(sequence) ? Math.max(highest, sequence) : highest;
  }, 0);
  return `${prefix}${String(highestSequence + 1).padStart(4, "0")}`;
}

function ensureFinanceDueInternalNumbers(dues: FinanceDue[]) {
  const highestByPrefix = new Map<string, number>();
  for (const due of dues) {
    if (!due.internalNumber) continue;
    const prefix = getFinanceDueNumberPrefix(due.direction, due.issueDate);
    if (!due.internalNumber.startsWith(prefix)) continue;
    const sequence = Number(due.internalNumber.slice(prefix.length));
    if (Number.isInteger(sequence)) highestByPrefix.set(prefix, Math.max(highestByPrefix.get(prefix) ?? 0, sequence));
  }
  return dues.map((due) => {
    if (due.internalNumber) return due;
    const prefix = getFinanceDueNumberPrefix(due.direction, due.issueDate);
    const sequence = (highestByPrefix.get(prefix) ?? 0) + 1;
    highestByPrefix.set(prefix, sequence);
    return { ...due, internalNumber: `${prefix}${String(sequence).padStart(4, "0")}` };
  });
}

const initialDueJournalEntries: JournalEntry[] = initialFinanceDueSeeds.reduce((entries: JournalEntry[], due) => {
  if (initialJournalEntries.some((entry) => entry.sourceDocument === due.documentNumber)) return entries;
  const isReceivable = due.direction === "A receber";
  const journal = initialJournals.find((item) => item.id === (isReceivable ? "journal-sales" : "journal-purchase"));
  if (!journal) return entries;
  const id = `entry-${due.id}`;
  const entryNumber = getNextEntryNumber([...initialJournalEntries, ...entries], journal, due.issueDate);
  const thirdPartyCode = isReceivable ? "3.1" : "3.2";
  const counterLine = isReceivable
    ? { accountCode: thirdPartyCode, debit: due.amount, credit: 0 }
    : { accountCode: due.counterAccountCode, debit: due.amount, credit: 0 };
  const balancingLine = isReceivable
    ? { accountCode: due.counterAccountCode, debit: 0, credit: due.amount }
    : { accountCode: thirdPartyCode, debit: 0, credit: due.amount };
  entries.push({
    id,
    entryNumber,
    date: due.issueDate,
    description: due.title,
    journalId: journal.id,
    journalCode: journal.code,
    journal: journal.name,
    numberingPeriod: getNumberingPeriod(due.issueDate, journal),
    documentNumber: formatJournalDocumentNumber(journal, due.issueDate, entryNumber),
    sourceDocument: due.documentNumber,
    reference: due.documentNumber,
    attachmentName: "",
    financeOrigin: true,
    status: "Contabilizado",
    lines: [
      { ...counterLine, id: `${id}-line-1` },
      { ...balancingLine, id: `${id}-line-2` },
    ],
  });
  return entries;
}, []);

const initialFinanceDues: FinanceDue[] = ensureFinanceDueInternalNumbers(initialFinanceDueSeeds.map((due) => ({
  ...due,
  journalEntryId: [...initialJournalEntries, ...initialDueJournalEntries].find((entry) => entry.sourceDocument === due.documentNumber)?.id,
  counterpartyAccountCode: getThirdPartyAccountOptions(due.direction === "A receber" ? "Cliente" : "Fornecedor")[0]?.code ?? "",
})));

const initialFinanceMovements: FinanceMovement[] = [
  { id: "finance-movement-1", accountId: "finance-bfa", date: "2026-12-09", description: "Recebimento · Projeto Kwanza", type: "Recebimento", direction: "Entrada", amount: 1250000, category: "Liquidação de cliente", reference: "FT 2024-087", dueId: "due-invoice-087", journalEntryId: "entry-7", reconciled: false },
  { id: "finance-movement-2", accountId: "finance-bfa", date: "2026-12-09", description: "Pagamento · ENDE", type: "Pagamento", direction: "Saída", amount: 86450, category: "Serviços", reference: "FR ENDE-12/26", journalEntryId: "entry-3", reconciled: false },
  { id: "finance-movement-3", accountId: "finance-bic", date: "2026-12-08", description: "Recebimento · Consultoria BFA", type: "Recebimento", direction: "Entrada", amount: 380000, category: "Liquidação de cliente", reference: "FT 2024-086", dueId: "due-invoice-086", journalEntryId: "entry-8", reconciled: false },
  { id: "finance-movement-4", accountId: "finance-cash", date: "2026-12-01", description: "Saldo inicial de caixa", type: "Saldo inicial", direction: "Entrada", amount: 300000, category: "Saldo inicial", reference: "GERAL/2026/0001", journalEntryId: "entry-1", reconciled: true },
];

const navItems: { label: AppPage; icon: IconName }[] = [
  { label: "Dashboard", icon: "grid" },
  { label: "Contabilidade", icon: "book" },
  { label: "Financeiro", icon: "wallet" },
  { label: "Relatórios", icon: "chart" },
];

const currency = (amount: number) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 }).format(amount);

const currencyExact = (amount: number) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

function normalizeContactName(value: string) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-AO");
}

function normalizeNif(value: string) {
  return value.trim().toLocaleUpperCase("pt-AO").replace(/[\s.-]/g, "");
}

function parseAmountInput(value: string) {
  const cleaned = value.trim().replace(/\s/g, "");
  if (!cleaned) return 0;
  const normalized = cleaned.includes(",") ? cleaned.replace(/\./g, "").replace(",", ".") : cleaned;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : null;
}

function getLocalDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidISODate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function getPostingDateError(date: string, accounting: AppSettings["accounting"]) {
  if (!isValidISODate(date)) return "Indique uma data válida para o lançamento.";
  if (!isValidISODate(accounting.exerciseStart) || !isValidISODate(accounting.exerciseEnd) || accounting.exerciseStart > accounting.exerciseEnd) {
    return "Configure um exercício económico válido antes de contabilizar.";
  }
  if (date < accounting.exerciseStart || date > accounting.exerciseEnd) {
    return `A data deve pertencer ao exercício aberto (${accounting.exerciseStart.split("-").reverse().join("/")} a ${accounting.exerciseEnd.split("-").reverse().join("/")}).`;
  }
  if (accounting.lockClosedPeriod && (accounting.closedPeriods ?? []).includes(date.slice(0, 7))) {
    const [year, month] = date.slice(0, 7).split("-");
    return `O período ${month}/${year} está bloqueado. Desbloqueie-o nas configurações para contabilizar.`;
  }
  return null;
}

function createOperationId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getFiscalYear(date: string) {
  return date.slice(0, 4) || getLocalDateString().slice(0, 4);
}

function getNumberingPeriod(date: string, journal: AccountingJournal) {
  const year = getFiscalYear(date);
  return journal.numberingFrequency === "Mensal" ? `${year}-${date.slice(5, 7) || "01"}` : year;
}

function getNextEntryNumber(entries: JournalEntry[], journal: AccountingJournal, date: string, excludeId?: string) {
  const period = getNumberingPeriod(date, journal);
  return entries.filter((entry) => entry.id !== excludeId && entry.journalId === journal.id && entry.numberingPeriod === period).reduce((max, entry) => Math.max(max, entry.entryNumber), 0) + 1;
}

function formatJournalDocumentNumber(journal: AccountingJournal, date: string, number: number) {
  if (!date) return "";
  const year = getFiscalYear(date);
  let prefix = journal.documentPrefix.trim().replace(/\/+$/, "") || journal.code;
  if (/\/\d{4}$/.test(prefix)) prefix = prefix.replace(/\/\d{4}$/, `/${year}`);
  else prefix = `${prefix}/${year}`;
  if (journal.numberingFrequency === "Mensal") prefix = `${prefix}/${date.slice(5, 7)}`;
  return `${prefix}/${String(number).padStart(4, "0")}`;
}

function normalizeSearchText(value: string) {
  return value.toLocaleLowerCase("pt-AO").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function recommendJournalAccounts(journal: AccountingJournal | null, description: string, entries: JournalEntry[], accounts: JournalAccount[] = initialJournalAccounts) {
  const preferredByType: Record<JournalType, string[]> = {
    Geral: [],
    Caixa: ["4.2", "7.4", "7.5", "3.1", "3.2", "6.1", "2.1"],
    Bancos: ["4.1", "4.3", "3.1", "3.2", "7.4", "7.5", "6.1"],
    Compras: ["2.1", "3.2", "3.3", "7.1", "7.2", "7.3", "7.4", "7.5"],
    Vendas: ["6.1", "3.1", "3.3", "4.1", "4.2", "2.1"],
    Personalizado: [],
  };
  const preferredCodes = journal ? [journal.defaultAccountCode, ...preferredByType[journal.type]].filter(Boolean) : [];
  const preferred = new Map(preferredCodes.map((code, index) => [code, index]));
  const postedEntries = entries.filter((entry): entry is PostedJournalEntry => entry.status === "Contabilizado").sort((left, right) => right.date.localeCompare(left.date));
  const usage = new Map<string, number>();
  const recency = new Map<string, number>();
  let position = 0;
  for (const entry of postedEntries) {
    for (const line of entry.lines) {
      usage.set(line.accountCode, (usage.get(line.accountCode) ?? 0) + 1);
      if (!recency.has(line.accountCode)) recency.set(line.accountCode, position);
      position += 1;
    }
  }
  const normalizedDescription = normalizeSearchText(description);
  const genericKeywords = new Set(["pagamento", "compra", "despesa", "receita"]);
  return accounts.filter((account) => account.active && account.postingAllowed).map((account) => {
    const preferenceRank = preferred.get(account.code);
    const keywordsMatch = account.keywords.some((keyword) => {
      const normalizedKeyword = normalizeSearchText(keyword);
      return !genericKeywords.has(normalizedKeyword) && normalizedDescription.includes(normalizedKeyword);
    });
    const nameMatch = normalizedDescription.length > 1 && normalizeSearchText(account.name).split(" ").some((word) => word.length > 2 && normalizedDescription.includes(word));
    const score = (preferenceRank === undefined ? 0 : 80 - preferenceRank * 5)
      + (usage.get(account.code) ?? 0) * 4
      + (recency.has(account.code) ? Math.max(0, 15 - (recency.get(account.code) ?? 0)) : 0)
      + (keywordsMatch || nameMatch ? 100 : 0);
    return { account, score };
  }).sort((left, right) => right.score - left.score || left.account.code.localeCompare(right.account.code)).map(({ account }) => account);
}

function getUserInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toLocaleUpperCase("pt-AO") || "U";
}

function Sidebar({ active, companyName, user, onLogout }: { active: string; companyName: string; user: AppSession; onLogout: () => void }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) setProfileOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  return (
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">k</div><span>kima<span className="brand-light">finance</span></span></div>
      <div className="company-switch"><div className="company-avatar">{companyName.charAt(0).toLocaleUpperCase("pt-AO") || "K"}</div><div className="company-copy"><strong>{companyName}</strong><span>Plano Professional</span></div><Icon name="chevron" size={15} /></div>
      <div className="sidebar-navigation" id="sidebar-navigation">
        <div className="nav-caption">MENU PRINCIPAL</div>
        <nav className="main-nav" aria-label="Navegação principal">
          {navItems.map((item) => (
            <Link
              key={item.label}
              className={`nav-item ${active === item.label ? "active" : ""}`}
              href={APP_PAGE_ROUTES[item.label]}
              title={item.label}
              aria-label={item.label}
              aria-current={active === item.label ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} /><span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="nav-caption management-caption">GESTÃO</div>
        <nav className="main-nav management-nav" aria-label="Gestão">
          <Link
            className={`nav-item ${active === "Clientes e fornecedores" ? "active" : ""}`}
            href={APP_PAGE_ROUTES["Clientes e fornecedores"]}
            title="Clientes e fornecedores"
            aria-label="Clientes e fornecedores"
            aria-current={active === "Clientes e fornecedores" ? "page" : undefined}
          >
            <Icon name="users" size={19} /><span>Clientes e fornecedores</span>
          </Link>
          <Link
            className={`nav-item ${active === "Configurações" ? "active" : ""}`}
            href={APP_PAGE_ROUTES.Configurações}
            title="Configurações"
            aria-label="Configurações"
            aria-current={active === "Configurações" ? "page" : undefined}
          >
            <Icon name="settings" size={19} /><span>Configurações</span>
          </Link>
        </nav>
      </div>
      <div className="sidebar-bottom">
        <div className={`profile-menu ${profileOpen ? "open" : ""}`} ref={profileMenuRef}>
          {profileOpen && (
            <div className="profile-menu-panel" role="menu" aria-label="Menu do utilizador">
              <button
                className="profile-menu-item"
                type="button"
                role="menuitem"
                onClick={() => { setProfileOpen(false); onLogout(); }}
              >
                <Icon name="logout" size={16} /><span>Terminar sessão</span>
              </button>
            </div>
          )}
          <button
            className="profile-row"
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            aria-label={`Conta de ${user.name}`}
            title={user.name}
          >
            <div className="profile-avatar">{getUserInitials(user.name)}</div>
            <span className="profile-info"><strong>{user.name}</strong><small>{user.email}</small></span>
            <Icon name="chevron" size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}

const headerPages: { label: string; icon: IconName; description: string }[] = [
  { label: "Dashboard", icon: "grid", description: "Visão geral financeira" },
  { label: "Contabilidade", icon: "book", description: "Lançamentos, diários e plano de contas" },
  { label: "Financeiro", icon: "wallet", description: "Contas, movimentos e tesouraria" },
  { label: "Clientes e fornecedores", icon: "users", description: "Contactos e contas correntes" },
  { label: "Relatórios", icon: "chart", description: "Mapas e exportações" },
  { label: "Configurações", icon: "settings", description: "Empresa e preferências" },
];

function Header({ page, companyName, query, user, journalEntries, movements, dues, contacts, onQuery, onNavigate, onLogout }: {
  page: string;
  companyName: string;
  query: string;
  user: AppSession;
  journalEntries: JournalEntry[];
  movements: FinanceMovement[];
  dues: FinanceDue[];
  contacts: Contact[];
  onQuery: (value: string) => void;
  onNavigate: (page: string) => void;
  onLogout: () => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const today = getLocalDateString();
  const term = normalizeSearchText(query.trim());

  const pageResults = term ? headerPages.filter((item) => normalizeSearchText(`${item.label} ${item.description}`).includes(term)).slice(0, 4) : [];
  const journalResults = term ? journalEntries.filter((entry) => normalizeSearchText(`${entry.documentNumber} ${entry.description} ${entry.journal} ${entry.date}`).includes(term)).slice(0, 4) : [];
  const movementResults = term ? movements.filter((movement) => normalizeSearchText(`${movement.description} ${movement.reference} ${movement.category}`).includes(term)).slice(0, 4) : [];
  const contactResults = term ? contacts.filter((contact) => normalizeSearchText(`${contact.name} ${contact.nif} ${contact.email} ${contact.phone}`).includes(term)).slice(0, 3) : [];
  const hasSearchResults = pageResults.length + journalResults.length + movementResults.length + contactResults.length > 0;
  const searchResultCount = pageResults.length + journalResults.length + movementResults.length + contactResults.length;

  const notifications = [
    ...dues
      .filter((due) => due.status !== "Liquidado" && due.dueDate && due.dueDate < today)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
      .map((due) => ({
        id: `due-${due.id}`,
        title: due.direction === "A pagar" ? `Obrigação vencida · ${due.counterparty}` : `Cobrança vencida · ${due.counterparty}`,
        detail: `Venceu a ${formatReportDate(due.dueDate)} · ${currency(Math.max(due.amount - due.paidAmount, 0))}`,
        page: "Financeiro",
        icon: (due.direction === "A pagar" ? "arrow-up" : "arrow-down") as IconName,
      })),
    ...journalEntries
      .filter((entry) => entry.status === "Rascunho")
      .map((entry) => ({
        id: `draft-${entry.id}`,
        title: `Rascunho por contabilizar · ${entry.documentNumber}`,
        detail: `${formatReportDate(entry.date)} · ${entry.description}`,
        page: "Contabilidade",
        icon: "book" as IconName,
      })),
  ].slice(0, 6);
  const unreadCount = notifications.filter((notification) => !readNotificationIds.includes(notification.id)).length;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase("pt-AO") === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen && !profileOpen && !notificationsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
      if (notificationsRef.current && !notificationsRef.current.contains(target)) setNotificationsOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [searchOpen, profileOpen, notificationsOpen]);

  const navigateTo = (target: string) => {
    onNavigate(target);
    onQuery("");
    setSearchOpen(false);
    setProfileOpen(false);
    setNotificationsOpen(false);
  };
  const toggleNotifications = () => {
    setNotificationsOpen((open) => !open);
    setProfileOpen(false);
    setSearchOpen(false);
    setReadNotificationIds(notifications.map((notification) => notification.id));
  };

  return (
    <header className="topbar">
      <div className="breadcrumbs">
        <span className="breadcrumb-company-mark" aria-hidden="true">k</span>
        <span className="breadcrumb-company">{companyName}</span>
        <span className="breadcrumb-legacy-company">Empresa</span>
        <span className="crumb-slash">/</span>
        <strong>{page}</strong>
      </div>
      <div className="topbar-actions">
        <div className="header-search" ref={searchRef}>
          <label className="search-box">
            <Icon name="search" size={17} />
            <input
              ref={searchInputRef}
              value={query}
              onChange={(event) => { onQuery(event.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Pesquisar..."
              aria-label="Pesquisar em toda a aplicação"
            />
            {query.trim() ? (
              <button
                type="button"
                className="search-clear-btn"
                aria-label="Limpar pesquisa"
                onClick={() => {
                  onQuery("");
                  searchInputRef.current?.focus();
                }}
              >
                ×
              </button>
            ) : (
              <kbd>Ctrl K</kbd>
            )}
          </label>
          {searchOpen && term.length > 0 && (
            <div className="header-search-panel" role="dialog" aria-label={`Resultados da pesquisa para ${query.trim()}`}>
              <div className="search-panel-head">
                <div>
                  <span>Resultados para</span>
                  <strong>“{query.trim()}”</strong>
                </div>
                <span>{searchResultCount} referência{searchResultCount === 1 ? "" : "s"}</span>
              </div>
              {pageResults.length > 0 && (
                <div className="search-group">
                  <div className="search-group-title">Páginas <span>{pageResults.length}</span></div>
                  {pageResults.map((item) => (
                    <button key={item.label} className="search-result" type="button" onClick={() => navigateTo(item.label)}>
                      <span className="search-result-icon"><Icon name={item.icon} size={15} /></span>
                      <span className="search-result-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
                    </button>
                  ))}
                </div>
              )}
              {journalResults.length > 0 && (
                <div className="search-group">
                  <div className="search-group-title">Lançamentos <span>{journalResults.length}</span></div>
                  {journalResults.map((entry) => (
                    <button key={entry.id} className="search-result" type="button" onClick={() => navigateTo("Contabilidade")}>
                      <span className="search-result-icon"><Icon name="book" size={15} /></span>
                      <span className="search-result-copy">
                        <strong>{entry.description}</strong>
                        <small>{formatReportDate(entry.date)} · {entry.journal} · {entry.status}</small>
                      </span>
                      <span className="search-result-reference">{entry.documentNumber}</span>
                    </button>
                  ))}
                </div>
              )}
              {movementResults.length > 0 && (
                <div className="search-group">
                  <div className="search-group-title">Movimentos financeiros <span>{movementResults.length}</span></div>
                  {movementResults.map((movement) => (
                    <button key={movement.id} className="search-result" type="button" onClick={() => navigateTo("Financeiro")}>
                      <span className="search-result-icon"><Icon name="wallet" size={15} /></span>
                      <span className="search-result-copy">
                        <strong>{movement.description}</strong>
                        <small>{formatReportDate(movement.date)} · {movement.type} · {currency(movement.amount)}</small>
                      </span>
                      <span className="search-result-reference">{movement.reference || "Sem referência"}</span>
                    </button>
                  ))}
                </div>
              )}
              {contactResults.length > 0 && (
                <div className="search-group">
                  <div className="search-group-title">Contactos <span>{contactResults.length}</span></div>
                  {contactResults.map((contact) => (
                    <button key={contact.id} className="search-result" type="button" onClick={() => navigateTo("Clientes e fornecedores")}>
                      <span className="search-result-icon"><Icon name="users" size={15} /></span>
                      <span className="search-result-copy"><strong>{contact.name}</strong><small>{contact.kind}</small></span>
                      <span className="search-result-reference">{contact.nif || "Sem NIF"}</span>
                    </button>
                  ))}
                </div>
              )}
              {!hasSearchResults && <div className="search-empty">Sem resultados para “{query.trim()}”.</div>}
              <div className="search-panel-foot"><span><kbd>↵</kbd> Abrir</span><span><kbd>Esc</kbd> Fechar</span></div>
            </div>
          )}
        </div>
        <div className="notifications" ref={notificationsRef}>
          <button
            className="icon-button notification-button"
            type="button"
            aria-label={unreadCount > 0 ? `Notificações (${unreadCount} por ler)` : "Notificações"}
            aria-haspopup="menu"
            aria-expanded={notificationsOpen}
            onClick={toggleNotifications}
          >
            <Icon name="bell" size={19} />
            {unreadCount > 0 && <i />}
          </button>
          {notificationsOpen && (
            <div className="notification-panel" role="menu" aria-label="Notificações">
              <div className="notification-panel-head">
                <strong>Notificações</strong>
                <span>{notifications.length > 0 ? `${notifications.length} pendente${notifications.length === 1 ? "" : "s"}` : "Tudo em ordem"}</span>
              </div>
              {notifications.length > 0 ? notifications.map((notification) => (
                <button key={notification.id} className="notification-item" type="button" role="menuitem" onClick={() => navigateTo(notification.page)}>
                  <span className="notification-item-icon"><Icon name={notification.icon} size={15} /></span>
                  <span className="notification-item-copy"><strong>{notification.title}</strong><small>{notification.detail}</small></span>
                </button>
              )) : <div className="notification-empty">Não existem notificações pendentes.</div>}
            </div>
          )}
        </div>
        <div className="topbar-divider" />
        <div className="top-profile" ref={profileRef}>
          {profileOpen && (
            <div className="profile-menu-panel top-profile-panel" role="menu" aria-label="Menu do utilizador">
              <div className="top-profile-summary"><strong>{user.name}</strong><small>{user.email}</small></div>
              <button
                className="profile-menu-item"
                type="button"
                role="menuitem"
                onClick={() => { setProfileOpen(false); onLogout(); }}
              >
                <Icon name="logout" size={16} /><span>Terminar sessão</span>
              </button>
            </div>
          )}
          <button
            className="top-user"
            type="button"
            onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false); setSearchOpen(false); }}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            aria-label={`Conta de ${user.name}`}
            title={user.name}
          >
            <div className="top-avatar">{getUserInitials(user.name)}</div>
            <span>{user.name}</span>
            <Icon name="chevron" size={14} />
          </button>
        </div>
      </div>
    </header>
  );
}

function SectionTitle({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: React.ReactNode }) {
  return <div className="section-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="title-actions">{children}</div></div>;
}

type AccountingEmptyAction = { label: string; onClick: () => void; primary?: boolean };

function AccountingEmptyState({ icon, title, description, action, secondaryAction, compact = false }: {
  icon: IconName;
  title: string;
  description: string;
  action?: AccountingEmptyAction;
  secondaryAction?: AccountingEmptyAction;
  compact?: boolean;
}) {
  return (
    <div className={`accounting-empty-state${compact ? " is-compact" : ""}`} role="status">
      <span className="accounting-empty-mark"><Icon name={icon} size={17} /></span>
      <div className="accounting-empty-copy"><strong>{title}</strong><p>{description}</p></div>
      {(action || secondaryAction) && <div className="accounting-empty-actions">
        {action && <button type="button" className={`button button-small ${action.primary ? "button-primary" : "button-outline"}`} onClick={action.onClick}>{action.label}</button>}
        {secondaryAction && <button type="button" className={`button button-small ${secondaryAction.primary ? "button-primary" : "button-outline"}`} onClick={secondaryAction.onClick}>{secondaryAction.label}</button>}
      </div>}
    </div>
  );
}

function PageBackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="page-back-link" type="button" onClick={onClick}><span aria-hidden="true">←</span>{label}</button>;
}

const dashboardPeriodOptions = ["Este mês", "Este trimestre", "Este ano"] as const;
const financePeriodOptions = ["Este mês", "Este trimestre", "Este ano", "Todo o período"] as const;

function PeriodSelect({ value, options, onChange, ariaLabel, variant = "field" }: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  variant?: "field" | "pill" | "compact";
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const openMenu = () => {
    setActiveIndex(Math.max(options.indexOf(value), 0));
    setOpen(true);
  };

  const choose = (option: string) => {
    onChange(option);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className={`category-select period-select-${variant}`} ref={containerRef}>
      <button
        type="button"
        ref={triggerRef}
        className="form-select-trigger period-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => { if (open) setOpen(false); else openMenu(); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) { openMenu(); return; }
            const delta = event.key === "ArrowDown" ? 1 : -1;
            setActiveIndex((current) => Math.min(Math.max(current + delta, 0), options.length - 1));
            return;
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (open) choose(options[activeIndex]);
            else openMenu();
            return;
          }
          if (event.key === "Escape" && open) {
            event.preventDefault();
            setOpen(false);
          }
        }}
      >
        {variant === "pill" && <Icon name="calendar" size={15} />}
        {variant === "compact" && <Icon name="calendar" size={13} />}
        <span className="period-select-value">{value}</span>
        <Icon name="chevron" size={14} />
      </button>
      {open && (
        <div className="category-select-menu period-select-menu" role="listbox" aria-label={ariaLabel ?? "Selecionar período"}>
          {options.map((option, index) => (
            <button
              key={option}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={option === value}
              className={`category-select-option ${option === value ? "selected" : ""} ${index === activeIndex ? "keyboard-active" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
            >
              <span>{option}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type SearchableOption = string | { value: string; label: string; description?: string; keywords?: string; disabled?: boolean };

function SearchableSelect({ value, options, onChange, ariaLabel, placeholder = "Selecione...", className = "", disabled = false, portalMenu = false }: {
  value: string;
  options: SearchableOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  portalMenu?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0, width: 0, maxHeight: 240 });

  const normalized = options.map((option) => typeof option === "string" ? { value: option, label: option } : option);
  const selected = normalized.find((option) => option.value === value) ?? null;
  const term = normalizeSearchText(search.trim());
  const filtered = term
    ? normalized.filter((option) => normalizeSearchText(`${option.label} ${option.value} ${option.description ?? ""} ${option.keywords ?? ""}`).includes(term))
    : normalized;

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, [open]);

  useEffect(() => {
    if (!open || !portalMenu) return;
    const updateMenuPosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      const opensAbove = spaceBelow < 260 && spaceAbove > spaceBelow;
      const availableSpace = opensAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(80, Math.min(280, availableSpace - 8));
      const top = opensAbove
        ? Math.max(8, rect.top - maxHeight - 5)
        : Math.min(window.innerHeight - maxHeight - 8, rect.bottom + 5);
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8));
      setMenuPosition({ top, left, width: rect.width, maxHeight });
    };
    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    document.addEventListener("scroll", updateMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      document.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [open, portalMenu]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, term]);

  const openMenu = () => {
    setSearch("");
    const selectedIndex = normalized.findIndex((option) => option.value === value);
    const firstEnabledIndex = normalized.findIndex((option) => !option.disabled);
    setActiveIndex(selectedIndex >= 0 && !normalized[selectedIndex].disabled ? selectedIndex : Math.max(firstEnabledIndex, 0));
    setOpen(true);
  };

  const choose = (option: { value: string; label: string; disabled?: boolean } | undefined) => {
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
    setSearch("");
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!filtered.length) return;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((current) => {
        let next = (current + delta + filtered.length) % filtered.length;
        for (let attempts = 0; attempts < filtered.length && filtered[next].disabled; attempts += 1) {
          next = (next + delta + filtered.length) % filtered.length;
        }
        return next;
      });
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(filtered[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setSearch("");
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  const menu = open ? (
    <div
      ref={menuRef}
      className={`category-select-menu searchable-menu${portalMenu ? " searchable-menu-portal" : ""}`}
      role="listbox"
      aria-label={ariaLabel ?? "Selecionar opção"}
      onKeyDown={portalMenu ? handleKeyDown : undefined}
      style={portalMenu ? { position: "fixed", top: menuPosition.top, left: menuPosition.left, width: menuPosition.width, maxHeight: menuPosition.maxHeight, zIndex: 110, visibility: menuPosition.width ? "visible" : "hidden" } : undefined}
    >
      <label className="category-select-search">
        <Icon name="search" size={13} />
        <input
          autoFocus
          type="search"
          value={search}
          aria-label={`Pesquisar ${ariaLabel ?? "opções"}`}
          onChange={(event) => { setSearch(event.target.value); setActiveIndex(0); }}
          placeholder="Pesquisar..."
        />
        {search && (
          <button
            type="button"
            className="search-clear-btn"
            aria-label="Limpar pesquisa"
            onClick={() => { setSearch(""); setActiveIndex(0); }}
          >
            ×
          </button>
        )}
      </label>
      <div className="category-select-options">
        {filtered.map((option, index) => (
          <button
            key={option.value}
            type="button"
            role="option"
            tabIndex={-1}
            disabled={option.disabled}
            ref={(element) => { optionRefs.current[index] = element; }}
            aria-selected={option.value === value}
            className={`category-select-option ${option.value === value ? "selected" : ""} ${index === activeIndex ? "keyboard-active" : ""}`}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => choose(option)}
          >
            <span className="category-option-check" aria-hidden="true">{option.value === value && <Icon name="check" size={13} />}</span>
            <span className="category-option-copy"><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span>
          </button>
        ))}
        {filtered.length === 0 && <div className="category-select-empty">Sem resultados para “{search.trim()}”.</div>}
      </div>
    </div>
  ) : null;

  return (
    <div className={`category-select searchable-select ${className}`} ref={containerRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        ref={triggerRef}
        className="form-select-trigger searchable-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => { if (open) setOpen(false); else openMenu(); }}
      >
        <span className={`searchable-value ${selected ? "" : "searchable-placeholder"}`}>{selected?.label ?? placeholder}</span>
        <Icon name="chevron" size={14} />
      </button>
      {menu && (portalMenu && typeof document !== "undefined" ? createPortal(menu, document.body) : menu)}
    </div>
  );
}

function ReportDateRangePicker({ startDate, endDate, onSelect }: {
  startDate: string;
  endDate: string;
  onSelect: (start: string, end: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [choosingMonth, setChoosingMonth] = useState(false);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(`${startDate}T12:00:00`));
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const monthName = new Intl.DateTimeFormat("pt-AO", { month: "long" }).format(visibleMonth);
  const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat("pt-AO", { month: "short" }).format(new Date(year, index, 1, 12)));
  const weekdayNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const firstWeekday = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0, 12).getDate();
  const calendarDays: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => toISODate(new Date(year, month, index + 1, 12))),
  ];
  while (calendarDays.length % 7 !== 0) calendarDays.push(null);
  const formatDate = (date: string) => date ? formatReportDate(date) : "Selecionar data";

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      setChoosingMonth(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const openCalendar = () => {
    const initialDate = startDate || getLocalDateString();
    setDraftStart(startDate);
    setDraftEnd(endDate);
    setVisibleMonth(new Date(`${initialDate}T12:00:00`));
    setChoosingMonth(false);
    setOpen(true);
  };

  const selectDay = (date: string) => {
    if (!draftStart || draftEnd || date < draftStart) {
      setDraftStart(date);
      setDraftEnd("");
      return;
    }
    setDraftEnd(date);
    onSelect(draftStart, date);
    setOpen(false);
    setChoosingMonth(false);
    triggerRef.current?.focus();
  };

  const changeMonth = (amount: number) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
  };

  return <div className="report-date-picker" ref={containerRef}>
    <button className="report-date-trigger" type="button" ref={triggerRef} aria-haspopup="dialog" aria-expanded={open} aria-label={`Selecionar período: ${formatDate(startDate)} até ${formatDate(endDate)}`} onClick={() => { if (open) setOpen(false); else openCalendar(); }}>
      <Icon name="calendar" size={16} />
      <span>{formatDate(startDate)} <i>—</i> {formatDate(endDate)}</span>
      <Icon name="chevron" size={14} />
    </button>
    {open && <div className="report-calendar-popover" role="dialog" aria-label="Selecionar intervalo de datas">
      <div className="report-calendar-summary">
        <span>Período do relatório</span>
        <strong>{formatDate(draftStart)} <i>—</i> {formatDate(draftEnd)}</strong>
        <small>{draftStart && !draftEnd ? "Agora selecione a data final." : "Selecione a data inicial no calendário."}</small>
      </div>
      <div className="report-calendar-navigation">
        <button type="button" aria-label="Mês anterior" onClick={() => changeMonth(-1)}>‹</button>
        <button className="report-calendar-month-trigger" type="button" aria-expanded={choosingMonth} onClick={() => setChoosingMonth((current) => !current)}>{monthName} {year}<Icon name="chevron" size={13} /></button>
        <button type="button" aria-label="Mês seguinte" onClick={() => changeMonth(1)}>›</button>
      </div>
      {choosingMonth ? <div className="report-calendar-month-picker">
        <div className="report-calendar-year"><button type="button" aria-label="Ano anterior" onClick={() => setVisibleMonth(new Date(year - 1, month, 1, 12))}>‹</button><strong>{year}</strong><button type="button" aria-label="Ano seguinte" onClick={() => setVisibleMonth(new Date(year + 1, month, 1, 12))}>›</button></div>
        <div className="report-calendar-month-grid">{monthNames.map((name, index) => <button type="button" className={index === month ? "selected" : ""} key={`${year}-${index}`} onClick={() => { setVisibleMonth(new Date(year, index, 1, 12)); setChoosingMonth(false); }}>{name}</button>)}</div>
      </div> : <div className="report-calendar-grid">
        {weekdayNames.map((name) => <span className="report-calendar-weekday" key={name}>{name}</span>)}
        {calendarDays.map((date, index) => {
          if (!date) return <span className="report-calendar-empty" key={`empty-${index}`} />;
          const isStart = date === draftStart;
          const isEnd = date === draftEnd;
          const isInRange = Boolean(draftStart && draftEnd && date > draftStart && date < draftEnd);
          const isToday = date === getLocalDateString();
          return <button type="button" key={date} className={`report-calendar-day${isStart || isEnd ? " selected" : ""}${isInRange ? " in-range" : ""}${isToday ? " today" : ""}`} aria-pressed={isStart || isEnd} aria-label={formatDate(date)} onClick={() => selectDay(date)}>{Number(date.slice(-2))}</button>;
        })}
      </div>}
      <div className="report-calendar-footer"><button type="button" onClick={() => { setOpen(false); setChoosingMonth(false); }}>Cancelar</button><span>Datas no formato dia/mês/ano</span></div>
    </div>}
  </div>;
}

function FinanceDatePicker({ value, onChange, ariaLabel, minDate, maxDate }: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  minDate?: string;
  maxDate?: string;
}) {
  const [open, setOpen] = useState(false);
  const [choosingMonth, setChoosingMonth] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number } | null>(null);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(`${(value || getLocalDateString())}T12:00:00`));
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const isDisabledDate = (date: string) => Boolean((minDate && date < minDate) || (maxDate && date > maxDate));
  const monthName = new Intl.DateTimeFormat("pt-AO", { month: "long" }).format(visibleMonth);
  const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat("pt-AO", { month: "short" }).format(new Date(year, index, 1, 12)));
  const weekdayNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const firstWeekday = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => toISODate(new Date(year, month, index + 1, 12))),
  ];
  while (calendarDays.length % 7 !== 0) calendarDays.push(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const updatePopoverPosition = () => {
      const triggerBounds = triggerRef.current?.getBoundingClientRect();
      const popover = popoverRef.current;
      if (!triggerBounds || !popover) return;
      const popoverHeight = popover.offsetHeight;
      const popoverWidth = popover.offsetWidth;
      const viewportMargin = 12;
      const gap = 8;
      const spaceBelow = window.innerHeight - triggerBounds.bottom - viewportMargin;
      const spaceAbove = triggerBounds.top - viewportMargin;
      const opensUp = spaceBelow < popoverHeight + gap && spaceAbove > spaceBelow;
      const requestedTop = opensUp
        ? triggerBounds.top - popoverHeight - gap
        : triggerBounds.bottom + gap;
      const maxTop = Math.max(viewportMargin, window.innerHeight - popoverHeight - viewportMargin);
      const maxLeft = Math.max(viewportMargin, window.innerWidth - popoverWidth - viewportMargin);
      setPopoverPosition({
        top: Math.max(viewportMargin, Math.min(requestedTop, maxTop)),
        left: Math.max(viewportMargin, Math.min(triggerBounds.left, maxLeft)),
      });
    };
    updatePopoverPosition();
    window.addEventListener("resize", updatePopoverPosition);
    document.addEventListener("scroll", updatePopoverPosition, true);
    return () => {
      window.removeEventListener("resize", updatePopoverPosition);
      document.removeEventListener("scroll", updatePopoverPosition, true);
    };
  }, [open, choosingMonth, month, year]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setChoosingMonth(false);
      setPopoverPosition(null);
      triggerRef.current?.focus();
    };
    document.addEventListener("keydown", handleEscape, true);
    return () => document.removeEventListener("keydown", handleEscape, true);
  }, [open]);

  const openCalendar = () => {
    const initialDate = value || getLocalDateString();
    setPopoverPosition(null);
    setVisibleMonth(new Date(`${initialDate}T12:00:00`));
    setChoosingMonth(false);
    setOpen(true);
  };

  const closeCalendar = () => {
    setOpen(false);
    setChoosingMonth(false);
    setPopoverPosition(null);
    triggerRef.current?.focus();
  };

  const selectDate = (date: string) => {
    if (isDisabledDate(date)) return;
    onChange(date);
    closeCalendar();
  };

  const changeMonth = (amount: number) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
  };

  return <div className="finance-date-picker" ref={containerRef}>
    <button className="finance-date-trigger" type="button" ref={triggerRef} aria-haspopup="dialog" aria-expanded={open} aria-label={`${ariaLabel}: ${formatReportDate(value)}`} onClick={() => { if (open) setOpen(false); else openCalendar(); }}>
      <Icon name="calendar" size={16} />
      <span>{formatReportDate(value)}</span>
      <Icon name="chevron" size={14} />
    </button>
    {open && typeof document !== "undefined" && createPortal(<div className="report-calendar-popover finance-calendar-popover" role="dialog" aria-label={ariaLabel} ref={popoverRef} style={{ top: popoverPosition?.top ?? 0, left: popoverPosition?.left ?? 0, visibility: popoverPosition ? "visible" : "hidden" }}>
      <div className="report-calendar-summary">
        <span>Selecionar data</span>
        <strong>{formatReportDate(value)}</strong>
        <small>Escolha o dia no calendário.</small>
      </div>
      <div className="report-calendar-navigation">
        <button type="button" aria-label="Mês anterior" onClick={() => changeMonth(-1)}>‹</button>
        <button className="report-calendar-month-trigger" type="button" aria-expanded={choosingMonth} onClick={() => setChoosingMonth((current) => !current)}>{monthName} {year}<Icon name="chevron" size={13} /></button>
        <button type="button" aria-label="Mês seguinte" onClick={() => changeMonth(1)}>›</button>
      </div>
      {choosingMonth ? <div className="report-calendar-month-picker">
        <div className="report-calendar-year"><button type="button" aria-label="Ano anterior" onClick={() => setVisibleMonth(new Date(year - 1, month, 1, 12))}>‹</button><strong>{year}</strong><button type="button" aria-label="Ano seguinte" onClick={() => setVisibleMonth(new Date(year + 1, month, 1, 12))}>›</button></div>
        <div className="report-calendar-month-grid">{monthNames.map((name, index) => <button type="button" className={index === month ? "selected" : ""} key={`${year}-${index}`} onClick={() => { setVisibleMonth(new Date(year, index, 1, 12)); setChoosingMonth(false); }}>{name}</button>)}</div>
      </div> : <div className="report-calendar-grid">
        {weekdayNames.map((name) => <span className="report-calendar-weekday" key={name}>{name}</span>)}
        {calendarDays.map((date, index) => {
          if (!date) return <span className="report-calendar-empty" key={`empty-${index}`} />;
          const isSelected = date === value;
          const isToday = date === getLocalDateString();
          const isDisabled = isDisabledDate(date);
          return <button type="button" key={date} disabled={isDisabled} className={`report-calendar-day${isSelected ? " selected" : ""}${isToday ? " today" : ""}${isDisabled ? " disabled" : ""}`} aria-pressed={isSelected} aria-label={formatReportDate(date)} onClick={() => selectDate(date)}>{Number(date.slice(-2))}</button>;
        })}
      </div>}
      <div className="report-calendar-footer"><button type="button" disabled={isDisabledDate(getLocalDateString())} onClick={() => selectDate(getLocalDateString())}>Hoje</button><span>Datas no formato dia/mês/ano</span><button type="button" onClick={closeCalendar}>Fechar</button></div>
    </div>, document.body)}
  </div>;
}

function Dashboard({ accounts, dues, movements, journalEntries, query, period, userName, onPeriod, onNavigate }: {
  accounts: FinanceAccount[];
  dues: FinanceDue[];
  movements: FinanceMovement[];
  journalEntries: JournalEntry[];
  query: string;
  period: string;
  userName: string;
  onPeriod: (period: string) => void;
  onNavigate: (page: string) => void;
}) {
  const today = getLocalDateString();
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const isInPeriod = (date: string) => {
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));
    return (period === "Este ano" && year === currentYear)
      || (period === "Este trimestre" && year === currentYear && Math.floor((month - 1) / 3) === Math.floor((currentMonth - 1) / 3))
      || (period === "Este mês" && year === currentYear && month === currentMonth);
  };
  const entryLines = journalEntries
    .filter((entry): entry is PostedJournalEntry => entry.status === "Contabilizado" && isInPeriod(entry.date))
    .flatMap((entry) => entry.lines);
  const income = entryLines.filter((line) => line.accountCode.startsWith("6")).reduce((total, line) => total + line.credit - line.debit, 0);
  const expenses = entryLines.filter((line) => line.accountCode.startsWith("7")).reduce((total, line) => total + line.debit - line.credit, 0);
  const availableBalance = accounts.filter((account) => account.active).reduce((total, account) => total + account.balance, 0);
  const openDues = dues.filter((due) => due.status !== "Liquidado");
  const receivableTotal = openDues.filter((due) => due.direction === "A receber").reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
  const payableTotal = openDues.filter((due) => due.direction === "A pagar").reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
  const chartMonths = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(currentYear, currentMonth - 12 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const monthMovements = movements.filter((movement) => movement.date.startsWith(key) && movement.type !== "Transferência" && movement.type !== "Saldo inicial");
    return {
      key,
      label: new Intl.DateTimeFormat("pt-AO", { month: "short" }).format(date),
      income: monthMovements.filter((movement) => movement.direction === "Entrada").reduce((total, movement) => total + movement.amount, 0),
      expense: monthMovements.filter((movement) => movement.direction === "Saída").reduce((total, movement) => total + movement.amount, 0),
    };
  });
  const maxFlow = Math.max(1, ...chartMonths.flatMap((month) => [month.income, month.expense]));
  const recentMovements = [...movements]
    .filter((movement) => `${movement.description} ${movement.reference} ${movement.category}`.toLocaleLowerCase("pt-AO").includes(query.toLocaleLowerCase("pt-AO")))
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 5);
  const formatScale = (value: number) => value >= 1000000 ? `${Math.round(value / 1000000)}M` : value >= 1000 ? `${Math.round(value / 1000)}K` : String(Math.round(value));
  return (
    <>
      <SectionTitle eyebrow="VISÃO GERAL" title={`Bom dia, ${userName.trim().split(/\s+/)[0]} 👋`} description="Aqui está o resumo financeiro da sua empresa.">
        <PeriodSelect variant="pill" value={period} options={dashboardPeriodOptions} onChange={onPeriod} ariaLabel="Período do dashboard" />
        <button className="button button-primary" onClick={() => onNavigate("Financeiro")}><Icon name="plus" size={17} /> Registar movimento</button>
      </SectionTitle>
      <div className="stats-grid">
        <div className="stat-card balance-card"><div className="stat-top"><span>Saldo disponível</span><span className="stat-icon blue"><Icon name="wallet" size={17} /></span></div><strong>{currency(availableBalance)}</strong><div className="simple-stat-foot">Saldo atual das contas financeiras</div></div>
        <div className="stat-card"><div className="stat-top"><span>Receitas contabilizadas</span><span className="stat-icon green"><Icon name="arrow-down" size={17} /></span></div><strong>{currency(income)}</strong><div className="simple-stat-foot">{period} · classe 6</div></div>
        <div className="stat-card"><div className="stat-top"><span>Despesas contabilizadas</span><span className="stat-icon orange"><Icon name="arrow-up" size={17} /></span></div><strong>{currency(expenses)}</strong><div className="simple-stat-foot">{period} · classe 7</div></div>
        <div className="stat-card"><div className="stat-top"><span>Resultado operacional</span><span className="stat-icon purple"><Icon name="chart" size={17} /></span></div><strong>{currency(income - expenses)}</strong><div className="simple-stat-foot">Receitas menos despesas · {period.toLowerCase()}</div></div>
      </div>
      <div className="dashboard-grid">
        <section className="panel cash-panel">
          <div className="panel-heading"><div><h2>Fluxo de caixa</h2><p>Movimentos financeiros dos últimos 12 meses</p></div><span className="select-small">Últimos 12 meses</span></div>
          <div className="chart-legend"><span><i className="legend-dot income-dot" />Entradas</span><span><i className="legend-dot expense-dot" />Saídas</span></div>
          <div className="chart-area">
            <div className="y-labels"><span>{formatScale(maxFlow)}</span><span>{formatScale(maxFlow * 2 / 3)}</span><span>{formatScale(maxFlow / 3)}</span><span>0</span></div>
            <div className="chart-content"><div className="grid-lines"><i /><i /><i /><i /></div><div className="bar-chart">{chartMonths.map((month) => <div className="bar-pair" key={month.key}><div className="bar income-bar" style={{ height: `${month.income ? Math.max(month.income / maxFlow * 100, 3) : 0}%` }} /><div className="bar expense-bar" style={{ height: `${month.expense ? Math.max(month.expense / maxFlow * 100, 3) : 0}%` }} /></div>)}</div><div className="x-labels">{chartMonths.map((month) => <span key={month.key}>{month.label}</span>)}</div></div>
          </div>
        </section>
        <section className="panel receivables-panel">
          <div className="panel-heading"><div><h2>Contas pendentes</h2><p>Resumo de cobranças e pagamentos</p></div><button className="more-button" aria-label="Mais opções"><Icon name="more" size={18} /></button></div>
          <div className="donut-wrap"><div className="donut"><div className="donut-center"><strong>{currency(receivableTotal + payableTotal)}</strong><span>em aberto</span></div></div></div>
          <div className="donut-legend"><div><span className="legend-label"><i className="legend-dot income-dot" />A receber</span><strong>{currency(receivableTotal)}</strong></div><div><span className="legend-label"><i className="legend-dot expense-dot" />A pagar</span><strong>{currency(payableTotal)}</strong></div></div>
          <div className="pending-note"><span className="pending-dot" /> {openDues.length} documentos aguardam liquidação <button className="pending-link" onClick={() => onNavigate("Financeiro")}>Ver financeiro <b>→</b></button></div>
        </section>
      </div>
      <section className="panel transactions-panel">
        <div className="panel-heading transactions-heading"><div><h2>Movimentos financeiros recentes</h2><p>Operações da Tesouraria com o respetivo lançamento contabilístico</p></div><button className="text-button" onClick={() => onNavigate("Financeiro")}>Ver financeiro <span>→</span></button></div>
        <FinanceMovementTable movements={recentMovements} accounts={accounts} />
      </section>
    </>
  );
}

function FinanceMovementTable({ movements, accounts }: { movements: FinanceMovement[]; accounts: FinanceAccount[] }) {
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>DESCRIÇÃO</th><th>CONTA / REFERÊNCIA</th><th>DATA</th><th>TIPO</th><th className="amount-cell">VALOR</th></tr></thead><tbody>{movements.map((movement) => <tr key={movement.id}>
    <td><strong>{movement.description}</strong></td>
    <td className="muted-cell">{accountNames.get(movement.accountId) ?? "Conta removida"} · {movement.reference || movement.category}</td>
    <td className="muted-cell">{movement.date.split("-").reverse().join("/")}</td>
    <td><span className={`type-pill ${movement.type === "Transferência" || movement.type === "Saldo inicial" ? "type-neutral" : movement.direction === "Entrada" ? "type-income" : "type-expense"}`}><i />{movement.type}</span></td>
    <td className={`amount-cell amount ${movement.direction === "Entrada" ? "amount-income" : ""}`}>{movement.direction === "Entrada" ? "+" : "−"} {currency(movement.amount)}</td>
  </tr>)}</tbody></table>{movements.length === 0 && <div className="empty-report">Ainda não existem movimentos financeiros.</div>}</div>;
}

function JournalAccountPicker({ lineId, lineNumber, selectedCode, journal, description, entries, isOpen, onToggle, onSelect }: { lineId: string; lineNumber: number; selectedCode: string; journal: AccountingJournal | null; description: string; entries: JournalEntry[]; isOpen: boolean; onToggle: (lineId: string) => void; onSelect: (code: string) => void }) {
  const journalAccounts = useContext(LedgerAccountsContext);
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const selectedAccount = journalAccounts.find((account) => account.code === selectedCode);
  const recommendations = recommendJournalAccounts(journal, description, entries, journalAccounts);
  const normalizedSearch = normalizeSearchText(search.trim());
  const searchResults = journalAccounts.filter((account) => account.active && account.postingAllowed && normalizeSearchText(`${account.code} ${account.name} ${account.detail} ${account.keywords.join(" ")}`).includes(normalizedSearch));

  const chooseAccount = (code: string) => {
    onSelect(code);
    setSearch("");
    setShowAll(false);
  };

  return <div className="journal-account-picker"><button type="button" className={`journal-account-trigger ${selectedAccount ? "has-account" : ""}`} aria-label={`Selecionar conta para linha ${lineNumber}`} aria-expanded={isOpen} onClick={() => { onToggle(lineId); setSearch(""); setShowAll(false); }}>{selectedAccount ? <><span className="picker-account-code">{selectedAccount.code}</span><span className="picker-account-name">{selectedAccount.name}</span></> : <><Icon name="search" size={14} /><span>Pesquisar ou selecionar conta...</span></>}<Icon name="chevron" size={14} /></button>{isOpen && <div className="account-picker-menu" role="dialog" aria-label={`Selecionar conta contabilística para linha ${lineNumber}`}><div className="account-picker-title"><strong>Selecionar conta contabilística</strong><small>Contas analíticas válidas · Exemplos demonstrativos</small></div><label className="account-picker-search"><Icon name="search" size={14} /><input autoFocus value={search} onChange={(event) => { setSearch(event.target.value); setShowAll(true); }} placeholder="Pesquisar por código ou designação..." /></label>{normalizedSearch ? <><div className="account-picker-section-title">Resultados do plano de contas</div><div className="account-picker-options">{searchResults.map((account) => <button type="button" role="option" aria-selected={account.code === selectedCode} className="account-picker-option" key={account.code} onClick={() => chooseAccount(account.code)}><span className="picker-account-code">{account.code}</span><span className="picker-account-copy"><strong>{account.name}</strong><small>{account.detail}</small></span></button>)}{searchResults.length === 0 && <div className="account-picker-empty">Nenhuma conta analítica ativa corresponde à pesquisa.</div>}</div></> : <><div className="account-picker-section-title">Contas recomendadas <small>para {journal?.name.toLocaleLowerCase("pt-AO") ?? "o diário selecionado"}</small></div><div className="account-picker-options">{recommendations.slice(0, 4).map((account) => <button type="button" role="option" aria-selected={account.code === selectedCode} className="account-picker-option" key={account.code} onClick={() => chooseAccount(account.code)}><span className="picker-account-code">{account.code}</span><span className="picker-account-copy"><strong>{account.name}</strong><small>{account.detail}</small></span><span className="recommended-pill">Recomendada</span></button>)}</div><button type="button" className="account-picker-browse" onClick={() => setShowAll((current) => !current)}>{showAll ? "Ocultar plano de contas" : "Explorar plano de contas"}<small>Pesquisar e selecionar qualquer conta analítica ativa</small></button>{showAll && <div className="account-picker-options account-picker-all">{journalAccounts.filter((account) => account.active && account.postingAllowed).map((account) => <button type="button" role="option" aria-selected={account.code === selectedCode} className="account-picker-option" key={account.code} onClick={() => chooseAccount(account.code)}><span className="picker-account-code">{account.code}</span><span className="picker-account-copy"><strong>{account.name}</strong><small>{account.detail}</small></span></button>)}</div>}</>}</div>}</div>;
}

function JournalConfigModal({ diaries, diary, onClose, onSave }: { diaries: AccountingJournal[]; diary: AccountingJournal | null; onClose: () => void; onSave: (journal: AccountingJournalPayload, diaryId?: string) => void }) {
  useEscapeKey(onClose);
  const journalAccounts = useContext(LedgerAccountsContext);
  const [code, setCode] = useState(diary?.code ?? "");
  const [name, setName] = useState(diary?.name ?? "");
  const [description, setDescription] = useState(diary?.description ?? "");
  const [type, setType] = useState<JournalType>(diary?.type ?? "Personalizado");
  const [defaultAccountCode, setDefaultAccountCode] = useState(diary?.defaultAccountCode ?? "");
  const [documentPrefix, setDocumentPrefix] = useState(diary?.documentPrefix ?? "");
  const [numberingFrequency, setNumberingFrequency] = useState<"Anual" | "Mensal">(diary?.numberingFrequency ?? "Anual");
  const [journalMode, setJournalMode] = useState<"manual" | "automatic">(diary?.manualAllowed ? "manual" : diary?.automaticAllowed ? "automatic" : "manual");
  const manualAllowed = journalMode === "manual";
  const automaticAllowed = journalMode === "automatic";
  const [error, setError] = useState("");
  const previewNumber = formatJournalDocumentNumber({
    id: diary?.id ?? "preview",
    code: code.trim().toUpperCase() || "NOVO",
    name,
    description,
    type,
    defaultAccountCode,
    documentPrefix: documentPrefix || code.trim().toUpperCase() || "NOVO",
    numberingFrequency,
    active: true,
    manualAllowed,
    automaticAllowed,
    isDefault: diary?.isDefault ?? false,
  }, getLocalDateString(), 1);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(normalizedCode)) {
      setError("Use um código com letras, números, hífen ou sublinhado.");
      return;
    }
    if (diaries.some((item) => item.id !== diary?.id && item.code.toUpperCase() === normalizedCode)) {
      setError("Já existe um diário com esse código nesta empresa.");
      return;
    }
    if (!name.trim()) {
      setError("Indique o nome do diário.");
      return;
    }
    if (!description.trim()) {
      setError("Indique a finalidade do diário.");
      return;
    }
    if (!documentPrefix.trim()) {
      setError("Indique o prefixo documental.");
      return;
    }
    onSave({
      code: normalizedCode,
      name: name.trim(),
      description: description.trim(),
      type,
      defaultAccountCode,
      documentPrefix: documentPrefix.trim(),
      numberingFrequency,
      active: diary?.active ?? true,
      manualAllowed,
      automaticAllowed,
    }, diary?.id);
  };

  return typeof document === "undefined" ? null : createPortal(
    <div className="modal-backdrop journal-config-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal journal-config-modal" role="dialog" aria-modal="true" aria-labelledby="journal-config-title">
        <div className="journal-config-header">
          <div className="journal-config-heading">
            <span className="journal-config-mark"><Icon name="receipt" size={18} /></span>
            <div><span className="eyebrow">CONTABILIDADE · DIÁRIO</span><h2 id="journal-config-title">{diary ? "Editar diário" : "Criar novo diário"}</h2><p>Defina a finalidade, a numeração e como este diário será utilizado.</p></div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="journal-config-body">
            <section className="journal-config-section">
              <div className="journal-config-section-heading"><span>01</span><div><h3>Identificação</h3><p>Informação para reconhecer e organizar este diário.</p></div></div>
              <div className="journal-config-grid journal-config-identity-grid">
                <label className="form-label">Código único *<input value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} placeholder="Ex.: SAL" /><small>Sem espaços; aceita letras, números, hífen e sublinhado.</small></label>
                <label className="form-label">Nome do diário *<input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="Ex.: Diário de salários" /></label>
              </div>
              <label className="form-label">Descrição / finalidade *<input value={description} onChange={(event) => { setDescription(event.target.value); setError(""); }} placeholder="Explique para que serve este diário" /></label>
            </section>
            <section className="journal-config-section">
              <div className="journal-config-section-heading"><span>02</span><div><h3>Configuração contabilística</h3><p>Defina o tipo de operações e a sequência dos documentos.</p></div></div>
              <div className="journal-config-grid">
                <div className="form-label"><span>Tipo</span><SearchableSelect value={type} onChange={(value) => setType(value as JournalType)} ariaLabel="Tipo de diário" portalMenu options={["Geral", "Caixa", "Bancos", "Compras", "Vendas", "Personalizado"]} /></div>
                <div className="form-label"><span className="journal-config-label-line">Conta predefinida <small>Opcional</small></span><SearchableSelect value={defaultAccountCode} onChange={setDefaultAccountCode} ariaLabel="Conta predefinida (opcional)" placeholder="Sem conta predefinida" portalMenu options={[{ value: "", label: "Sem conta predefinida" }, ...journalAccounts.filter((account) => account.active && account.postingAllowed).map((account) => ({ value: account.code, label: `${account.code} · ${account.name}` }))]} /></div>
                <label className="form-label">Prefixo documental *<input value={documentPrefix} onChange={(event) => { setDocumentPrefix(event.target.value); setError(""); }} placeholder="Ex.: SAL ou SAL/2026" /></label>
                <div className="form-label"><span>Frequência da numeração</span><SearchableSelect value={numberingFrequency} onChange={(value) => setNumberingFrequency(value as "Anual" | "Mensal")} ariaLabel="Frequência da numeração" portalMenu options={["Anual", "Mensal"]} /></div>
              </div>
              <div className="journal-number-preview">
                <span className="journal-number-preview-icon"><Icon name="receipt" size={16} /></span>
                <div><span>PRÓXIMO NÚMERO DE DOCUMENTO</span><small>A sequência é gerada automaticamente pelo diário.</small></div>
                <strong>{previewNumber}</strong>
              </div>
            </section>
            <section className="journal-config-section">
              <div className="journal-config-section-heading"><span>03</span><div><h3>Como este diário será utilizado?</h3><p>Escolha a modalidade que melhor representa este diário.</p></div></div>
              <div className="journal-mode-guidance"><strong>Escolha uma modalidade</strong><span>Ao guardar, a opção não selecionada ficará inativa. Pode alterar esta escolha ao editar o diário.</span></div>
              <fieldset className="journal-mode-fieldset">
                <legend>Modalidade do diário</legend>
                <label className={`journal-mode-option${manualAllowed ? " is-selected" : ""}`}>
                  <input className="journal-mode-input" type="radio" name="journal-mode" value="manual" checked={manualAllowed} onChange={() => { setJournalMode("manual"); setError(""); }} aria-describedby="journal-manual-mode-description" />
                  <span className="journal-mode-copy"><strong>Lançamentos manuais</strong><small id="journal-manual-mode-description">Permite criar e contabilizar lançamentos diretamente neste diário.</small></span>
                  <span className="journal-mode-radio" aria-hidden="true"><span /></span>
                </label>
                <label className={`journal-mode-option${automaticAllowed ? " is-selected" : ""}`}>
                  <input className="journal-mode-input" type="radio" name="journal-mode" value="automatic" checked={automaticAllowed} onChange={() => { setJournalMode("automatic"); setError(""); }} aria-describedby="journal-automatic-mode-description" />
                  <span className="journal-mode-copy"><strong>Lançamentos automáticos</strong><small id="journal-automatic-mode-description">Permite que operações compatíveis encaminhem movimentos para este diário.</small></span>
                  <span className="journal-mode-radio" aria-hidden="true"><span /></span>
                </label>
              </fieldset>
            </section>
            {diary && <div className="account-mapping"><span>Histórico preservado</span><small>A alteração afeta apenas novos lançamentos. Documentos existentes mantêm o nome, código e número originais. Diários com movimentos não podem ser eliminados; desative-os.</small></div>}
          </div>
          <div className="journal-config-footer">
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> Guardar diário</button></div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function JournalEntryModal({ userId, teamId, entries, diaries, draft, initialDate, accounting, onClose, onSave }: { userId: string; teamId?: string; entries: JournalEntry[]; diaries: AccountingJournal[]; draft: DraftJournalEntry | null; initialDate?: string; accounting: AppSettings["accounting"]; onClose: () => void; onSave: (entry: JournalEntryPayload, draftId?: string) => string | null }) {
  useEscapeKey(onClose);
  const journalAccounts = useContext(LedgerAccountsContext);
  const currentDate = getLocalDateString();
  const openPeriodStart = accounting.exerciseStart;
  const openPeriodEnd = accounting.exerciseEnd;
  const [date, setDate] = useState(draft?.date || initialDate || currentDate);
  const [description, setDescription] = useState(draft?.description ?? "");
  const [journalId, setJournalId] = useState(draft?.journalId ?? diaries.find((journal) => journal.active && journal.manualAllowed)?.id ?? "");
  const [sourceDocument, setSourceDocument] = useState(draft?.sourceDocument ?? "");
  const [reference, setReference] = useState(draft?.reference ?? "");
  const [attachmentName, setAttachmentName] = useState(draft?.attachmentName ?? "");
  const [attachmentFileId, setAttachmentFileId] = useState(draft?.attachmentFileId ?? "");
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [error, setError] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const lineSequence = useRef(draft?.lines.length ?? 2);
  const [lines, setLines] = useState<DraftJournalLine[]>(() => draft ? draft.lines.map((line) => ({ ...line, debit: String(line.debit), credit: String(line.credit) })) : [
    { id: "draft-1", accountCode: "", debit: "", credit: "", description: "", costCenter: "", counterparty: "" },
    { id: "draft-2", accountCode: "", debit: "", credit: "", description: "", costCenter: "", counterparty: "" },
  ]);
  const selectedJournal = diaries.find((journal) => journal.id === journalId) ?? null;
  const availableJournals = diaries.filter((journal) => journal.active && journal.manualAllowed);
  const draftJournalAvailable = selectedJournal && !availableJournals.some((journal) => journal.id === selectedJournal.id);
  const nextNumber = selectedJournal ? getNextEntryNumber(entries, selectedJournal, date, draft?.id) : null;
  const documentNumber = selectedJournal && nextNumber !== null ? formatJournalDocumentNumber(selectedJournal, date, nextNumber) : "";
  const parsedLines = lines.map((line) => ({ ...line, parsedDebit: parseAmountInput(line.debit), parsedCredit: parseAmountInput(line.credit) }));
  const debitTotal = parsedLines.reduce((total, line) => total + (typeof line.parsedDebit === "number" ? line.parsedDebit : 0), 0);
  const creditTotal = parsedLines.reduce((total, line) => total + (typeof line.parsedCredit === "number" ? line.parsedCredit : 0), 0);
  const linesAreValid = parsedLines.length >= 2 && parsedLines.every((line) => {
    const account = journalAccounts.find((item) => item.code === line.accountCode);
    return Boolean(account?.active && account.postingAllowed)
      && line.parsedDebit !== null
      && line.parsedCredit !== null
      && line.parsedDebit >= 0
      && line.parsedCredit >= 0
      && ((line.parsedDebit > 0) !== (line.parsedCredit > 0));
  });
  const isBalanced = linesAreValid && Math.round(debitTotal * 100) === Math.round(creditTotal * 100);
  const dateError = getPostingDateError(date, accounting);
  const validDate = !dateError;
  const journalSteps = ["Dados", "Linhas", "Resumo"];
  const getStepBlocker = (target: number) => {
    if (target >= 1) {
      if (!date) return "A data do lançamento é obrigatória.";
      if (dateError) return dateError;
      if (!selectedJournal) return "Selecione um diário contabilístico.";
      if (!selectedJournal.active || !selectedJournal.manualAllowed) return "Este diário está inativo ou não permite lançamentos manuais.";
      if (!description.trim()) return "A descrição do lançamento é obrigatória.";
    }
    if (target >= 2) {
      if (lines.length < 2) return "Adicione pelo menos duas linhas contabilísticas.";
      if (!linesAreValid) return "Cada linha deve ter uma conta analítica ativa e um valor positivo apenas no débito ou no crédito.";
      if (!isBalanced) return "O lançamento não está equilibrado: os totais de débitos e créditos devem ser iguais.";
    }
    return "";
  };
  const goToStep = (target: number) => {
    if (target === step) return;
    if (target === journalSteps.length - 1) {
      setError("");
      setStep(target);
      return;
    }
    if (target > step) {
      for (let next = step + 1; next <= target; next += 1) {
        const blocker = getStepBlocker(next);
        if (blocker) {
          setError(blocker);
          return;
        }
      }
    }
    setError("");
    setStep(target);
  };

  const updateLine = (id: string, field: keyof DraftJournalLine, value: string) => {
    setLines((current) => current.map((line) => line.id === id ? { ...line, [field]: value } : line));
    setError("");
  };

  const applyTemplate = (id: string) => {
    const template = journalTemplates.find((item) => item.id === id);
    setTemplateId(id);
    if (!template) return;
    const templateJournal = diaries.find((item) => item.code === template.journalCode);
    if (!templateJournal?.active || !templateJournal.manualAllowed) {
      setError("O diário associado a este modelo está inativo ou não permite lançamentos manuais.");
      return;
    }
    setDescription(template.description);
    setJournalId(templateJournal.id);
    setLines(template.lines.map((line) => ({
      id: `draft-${++lineSequence.current}`,
      accountCode: line.accountCode,
      debit: line.side === "debit" ? "" : "0,00",
      credit: line.side === "credit" ? "" : "0,00",
      description: "",
      costCenter: "",
      counterparty: "",
    })));
    setError("");
  };

  const saveDraft = () => {
    if (!date) {
      setError("A data do lançamento é obrigatória, mesmo para um rascunho.");
      return;
    }
    if (!selectedJournal) {
      setError("Selecione um diário contabilístico para guardar o rascunho.");
      return;
    }
    const result = onSave({
      status: "Rascunho",
      date,
      description: description.trim(),
      journalId,
      sourceDocument: sourceDocument.trim(),
      reference: reference.trim(),
      attachmentName,
      attachmentFileId: attachmentFileId || undefined,
      lines: lines.map((line) => ({ ...line })),
    }, draft?.id);
    if (result) {
      setError(result);
      return;
    }
    onClose();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < journalSteps.length - 1) {
      goToStep(step + 1);
      return;
    }
    if (!date) {
      setError("A data do lançamento é obrigatória.");
      return;
    }
    if (dateError) {
      setError(dateError);
      return;
    }
    if (!selectedJournal) {
      setError("Selecione um diário contabilístico.");
      return;
    }
    if (!selectedJournal.active || !selectedJournal.manualAllowed) {
      setError("Este diário está inativo ou não permite lançamentos manuais.");
      return;
    }
    if (!description.trim()) {
      setError("A descrição do lançamento é obrigatória.");
      return;
    }
    if (lines.length < 2) {
      setError("Adicione pelo menos duas linhas contabilísticas.");
      return;
    }
    if (!linesAreValid) {
      setError("Cada linha deve ter uma conta analítica ativa e um valor positivo apenas no débito ou no crédito.");
      return;
    }
    if (!isBalanced) {
      setError("O lançamento não está equilibrado: os totais de débitos e créditos devem ser iguais.");
      return;
    }
    const result = onSave({
      status: "Contabilizado",
      date,
      description: description.trim(),
      journalId,
      sourceDocument: sourceDocument.trim(),
      reference: reference.trim(),
      attachmentName,
      attachmentFileId: attachmentFileId || undefined,
      lines: parsedLines.map((line) => ({ id: line.id, accountCode: line.accountCode, description: line.description, costCenter: line.costCenter, counterparty: line.counterparty, debit: line.parsedDebit ?? 0, credit: line.parsedCredit ?? 0 })),
    }, draft?.id);
    if (result) {
      setError(result);
      return;
    }
    onClose();
  };

  return typeof document === "undefined" ? null : createPortal(<div className="modal-backdrop journal-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal journal-modal" role="dialog" aria-modal="true" aria-labelledby="journal-modal-title">
      <div className="modal-header"><div><span className="eyebrow">CONTABILIDADE · PGC · MANUAL</span><h2 id="journal-modal-title">{draft ? "Editar rascunho" : "Novo lançamento"}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
      <ol className="journal-steps" aria-label="Passos do lançamento">
        {journalSteps.map((label, index) => <li key={label} className={`journal-step${index === step ? " active" : ""}${index < step ? " done" : ""}`}>
          <button type="button" onClick={() => goToStep(index)} aria-current={index === step ? "step" : undefined}>
            <span className="journal-step-dot">{index < step ? <Icon name="check" size={12} /> : index + 1}</span>
            <span className="journal-step-label">{label}</span>
          </button>
        </li>)}
      </ol>
      <form onSubmit={submit}>
        {step === 0 && <section className="journal-form-section">
          <div className="journal-section-heading"><strong>Dados do lançamento</strong><span>Campos com * são obrigatórios para contabilizar</span></div>
          <div className="journal-form-meta">
            <div className="form-label"><span>Data *</span><FinanceDatePicker value={date} minDate={openPeriodStart} maxDate={openPeriodEnd} onChange={(value) => { setDate(value); setError(""); }} ariaLabel="Data do lançamento" /></div>
            <div className="form-label"><span>Diário *</span><SearchableSelect value={journalId} onChange={(value) => { setJournalId(value); setError(""); }} ariaLabel="Diário do lançamento" portalMenu options={[{ value: "", label: "Selecionar diário ativo" }, ...(draftJournalAvailable && selectedJournal ? [{ value: selectedJournal.id, label: `${selectedJournal.code} · ${selectedJournal.name} (inativo ou não manual)`, disabled: true }] : []), ...availableJournals.map((journal) => ({ value: journal.id, label: `${journal.code} · ${journal.name}` }))]} /></div>
            <label className="form-label">Número do lançamento<input value={documentNumber} placeholder="Selecione um diário" readOnly aria-readonly="true" /><small className="field-hint">Gerado pelo diário · {selectedJournal?.numberingFrequency ?? "Numeração pendente"}</small></label>
          </div>
          {selectedJournal?.defaultAccountCode && <div className="journal-default-account">Conta predefinida do diário: <strong>{selectedJournal.defaultAccountCode} · {journalAccounts.find((account) => account.code === selectedJournal.defaultAccountCode)?.name ?? "Conta"}</strong></div>}
          <label className="form-label">Descrição *<input value={description} onChange={(event) => { setDescription(event.target.value); setError(""); }} placeholder="Descreva a operação contabilística..." autoFocus /></label>
          <div className="journal-form-meta journal-document-grid"><label className="form-label">Documento de origem<input value={sourceDocument} onChange={(event) => setSourceDocument(event.target.value)} placeholder="Ex.: FT 001/2026 (opcional)" /></label><label className="form-label">Referência<input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Referência interna ou externa (opcional)" /></label></div>
          <div className="journal-attachment-row"><label className="form-label journal-attachment-label">Anexo (opcional)<span className="journal-file-control"><input className="journal-file-input" aria-label="Selecionar ficheiro de anexo" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" disabled={uploadingAttachment} onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setUploadingAttachment(true);
            setError("");
            try {
              const uploaded = await uploadAttachment(file, userId, teamId);
              if (attachmentFileId) await deleteAttachment(attachmentFileId).catch(() => undefined);
              setAttachmentName(uploaded.fileName);
              setAttachmentFileId(uploaded.fileId);
            } catch (uploadError) {
              console.error("Erro ao enviar anexo para o Appwrite Storage.", uploadError);
              setError("Não foi possível enviar o anexo para o Appwrite Storage.");
            } finally {
              setUploadingAttachment(false);
              event.target.value = "";
            }
          }} /><span className="journal-file-prompt"><span className="journal-file-icon"><Icon name="receipt" size={15} /></span><span><strong>{uploadingAttachment ? "A enviar anexo..." : "Selecionar ficheiro"}</strong><small>PDF, PNG, JPG ou WEBP</small></span><span className="journal-file-action">{uploadingAttachment ? "Aguarde" : "Procurar"}</span></span></span></label>{!uploadingAttachment && attachmentName && <span className="attachment-name"><Icon name="receipt" size={14} /> {attachmentFileId ? <a href={getAttachmentViewUrl(attachmentFileId)} target="_blank" rel="noreferrer">{attachmentName}</a> : attachmentName}<button type="button" aria-label="Remover anexo" onClick={() => {
            if (attachmentFileId) deleteAttachment(attachmentFileId).catch(() => undefined);
            setAttachmentName("");
            setAttachmentFileId("");
          }}>×</button></span>}</div>
          <div className="form-label journal-template-label"><span>Modelo de lançamento (opcional)</span><SearchableSelect value={templateId} onChange={applyTemplate} ariaLabel="Modelo de lançamento" portalMenu options={[{ value: "", label: "Escolher um modelo para sugerir contas" }, ...journalTemplates.map((template) => ({ value: template.id, label: template.name }))]} /><small className="field-hint">Os modelos preenchem contas sugeridas. Confirme as contas e valores antes de contabilizar.</small></div>
        </section>}
        {step === 1 && <section className="journal-form-section">
          <div className="journal-section-heading"><strong>Linhas do lançamento</strong><span>Adicione as contas e indique os valores correspondentes</span></div>
          <div className="journal-line-head"><span>CONTA CONTABILÍSTICA</span><span>DÉBITO (AOA)</span><span>CRÉDITO (AOA)</span><span /></div>
          <div className="journal-lines">{lines.map((line, index) => <div className="journal-line-card" key={line.id}>
            <div className="journal-line"><JournalAccountPicker lineId={line.id} lineNumber={index + 1} selectedCode={line.accountCode} journal={selectedJournal} description={`${description} ${line.description ?? ""}`} entries={entries} isOpen={openPickerId === line.id} onToggle={(id) => setOpenPickerId((current) => current === id ? null : id)} onSelect={(code) => { updateLine(line.id, "accountCode", code); setOpenPickerId(null); }} /><label className="journal-amount-field"><span>Débito (AOA)</span><input aria-label={`Débito da linha ${index + 1}`} inputMode="decimal" value={line.debit} onChange={(event) => updateLine(line.id, "debit", event.target.value)} placeholder="0,00" /></label><label className="journal-amount-field"><span>Crédito (AOA)</span><input aria-label={`Crédito da linha ${index + 1}`} inputMode="decimal" value={line.credit} onChange={(event) => updateLine(line.id, "credit", event.target.value)} placeholder="0,00" /></label><button type="button" className="icon-button journal-remove" aria-label={`Remover linha ${index + 1}`} disabled={lines.length <= 2} onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}><Icon name="close" size={15} /></button></div>
            <div className="journal-line-details"><label><span>Descrição da linha</span><input aria-label={`Descrição da linha ${index + 1}`} value={line.description ?? ""} onChange={(event) => updateLine(line.id, "description", event.target.value)} placeholder="Opcional" /></label><label><span>Centro de custo</span><input aria-label={`Centro de custo da linha ${index + 1}`} value={line.costCenter ?? ""} onChange={(event) => updateLine(line.id, "costCenter", event.target.value)} placeholder="Opcional" /></label><label><span>Cliente/Fornecedor</span><input aria-label={`Cliente ou fornecedor da linha ${index + 1}`} value={line.counterparty ?? ""} onChange={(event) => updateLine(line.id, "counterparty", event.target.value)} placeholder="Opcional" /></label></div>
          </div>)}</div>
          <button type="button" className="text-button journal-add-line" onClick={() => setLines((current) => [...current, { id: `draft-${++lineSequence.current}`, accountCode: "", debit: "", credit: "", description: "", costCenter: "", counterparty: "" }])}><Icon name="plus" size={14} /> Adicionar linha</button>
        </section>}
        {step === 2 && <section className="journal-form-section journal-validation-section">
          <div className="journal-section-heading"><strong>Resumo e validação</strong><span>Exercício aberto: {openPeriodStart.split("-").reverse().join("/")} – {openPeriodEnd.split("-").reverse().join("/")}</span></div>
          <div className="journal-review-meta"><div><span>Data</span><strong>{date ? date.split("-").reverse().join("/") : "—"}</strong></div><div><span>Diário</span><strong>{selectedJournal ? `${selectedJournal.code} · ${selectedJournal.name}` : "—"}</strong></div><div><span>Descrição</span><strong>{description.trim() || "—"}</strong></div><button type="button" className="button button-small button-outline" onClick={() => goToStep(0)}>Revisar dados</button></div>
          <div className="journal-totals"><div><span>Total de débitos</span><strong>{currencyExact(debitTotal)}</strong></div><div><span>Total de créditos</span><strong>{currencyExact(creditTotal)}</strong></div><div><span>Diferença</span><strong>{currencyExact(Math.abs(debitTotal - creditTotal))}</strong></div><small className={isBalanced && validDate ? "journal-balanced" : "journal-unbalanced"}>{isBalanced && validDate ? "Lançamento equilibrado e pronto para contabilizar" : dateError ?? "Preencha as contas e os valores para validar o lançamento"}</small></div>
          <p className="journal-demo-note">Os anexos são guardados no Appwrite Storage.</p>
        </section>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-actions journal-modal-actions"><span className="journal-step-progress">Passo {step + 1} de {journalSteps.length}</span><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="button" className="button button-outline" onClick={saveDraft}>Guardar rascunho</button>{step > 0 && <button type="button" className="button button-outline" onClick={() => goToStep(step - 1)}>Voltar</button>}{step < journalSteps.length - 1 ? <button type="button" className="button button-primary" onClick={() => goToStep(step + 1)}>Continuar</button> : <button type="submit" className="button button-primary" disabled={!isBalanced || !validDate || !selectedJournal?.active || !selectedJournal.manualAllowed}><Icon name="check" size={16} /> Validar e contabilizar</button>}</div>
      </form>
    </div>
  </div>, document.body);
}

function JournalManagement({ diaries, entries, onSaveDiary, onToggleDiary }: { diaries: AccountingJournal[]; entries: JournalEntry[]; onSaveDiary: (journal: AccountingJournalPayload, diaryId?: string) => void; onToggleDiary: (diaryId: string) => void }) {
  const journalAccounts = useContext(LedgerAccountsContext);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDiary, setEditingDiary] = useState<AccountingJournal | null>(null);
  const [selectedDiaryId, setSelectedDiaryId] = useState<string | null>(null);
  const normalizedSearch = normalizeSearchText(search.trim());
  const filteredDiaries = diaries.filter((diary) => normalizeSearchText(`${diary.code} ${diary.name} ${diary.description} ${diary.type}`).includes(normalizedSearch));
  const selectedDiary = diaries.find((diary) => diary.id === selectedDiaryId) ?? null;
  const diaryEntries = selectedDiary ? entries.filter((entry) => entry.journalId === selectedDiary.id).sort((left, right) => right.date.localeCompare(left.date)) : [];
  const openNewDiary = () => {
    setEditingDiary(null);
    setModalOpen(true);
  };
  const openEditDiary = (diary: AccountingJournal) => {
    setEditingDiary(diary);
    setModalOpen(true);
  };
  const saveDiary = (payload: AccountingJournalPayload, diaryId?: string) => {
    onSaveDiary(payload, diaryId);
    setModalOpen(false);
    setEditingDiary(null);
  };
  const formatDate = (date: string) => date ? date.split("-").reverse().join("/") : "—";
  const lineAmount = (amount: number | string) => typeof amount === "number" ? amount : parseAmountInput(amount) ?? 0;

  return <>
    <section className="panel journal-management-panel">
      <div className="panel-heading journal-management-heading">
        <div><h2>Diários contabilísticos</h2><p>Configure a numeração e a utilização dos diários desta empresa.</p></div>
        <button className="button button-primary" onClick={openNewDiary}><Icon name="plus" size={16} /> Criar novo diário</button>
      </div>
      <div className="journal-management-toolbar">
        <span className="journal-management-count"><strong>{diaries.filter((diary) => diary.active).length} ativos</strong> · {diaries.length} configurados</span>
        <label className="account-search"><Icon name="search" size={16} /><input placeholder="Pesquisar diário..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
      <div className={`table-scroll${filteredDiaries.length === 0 ? " accounting-empty-table" : ""}`}>
        <table className="data-table journal-management-table">
          <thead><tr><th>CÓDIGO / DIÁRIO</th><th>TIPO</th><th>CONTA PREDEFINIDA</th><th>NUMERAÇÃO</th><th>MOVIMENTOS</th><th>ESTADO</th><th>AÇÕES</th></tr></thead>
          <tbody>{filteredDiaries.map((diary) => {
            const relatedEntries = entries.filter((entry) => entry.journalId === diary.id);
            const today = getLocalDateString();
            const exampleNumber = formatJournalDocumentNumber(diary, today, getNextEntryNumber(entries, diary, today));
            const defaultAccount = journalAccounts.find((account) => account.code === diary.defaultAccountCode);
            return <tr key={diary.id} tabIndex={0} aria-label={`Ver histórico do diário ${diary.name}`} onClick={() => setSelectedDiaryId(diary.id)} onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setSelectedDiaryId(diary.id);
              }
            }}>
              <td><span className="journal-management-code">{diary.code}</span><strong className="account-title journal-management-name">{diary.name}{diary.isDefault && <span className="journal-default-pill">Predefinido</span>}</strong><small className="journal-management-description">{diary.description}</small></td>
              <td>{diary.type}</td>
              <td>{defaultAccount ? <><span className="account-code">{defaultAccount.code}</span><small className="journal-management-description">{defaultAccount.name}</small></> : "—"}</td>
              <td><span>{diary.numberingFrequency}</span><small className="journal-management-description">{exampleNumber}</small></td>
              <td>{relatedEntries.length}</td>
              <td><span className={`category-status ${diary.active ? "status-active" : "status-inactive"}`}><i />{diary.active ? "Ativo" : "Inativo"}</span><small className="journal-management-description">{diary.manualAllowed ? "Manual" : ""}{diary.manualAllowed && diary.automaticAllowed ? " · " : ""}{diary.automaticAllowed ? "Automático" : ""}</small></td>
              <td><div className="journal-management-actions"><button className="category-toggle" onClick={(event) => { event.stopPropagation(); openEditDiary(diary); }}>Editar</button><button className="category-toggle" onClick={(event) => { event.stopPropagation(); onToggleDiary(diary.id); }}>{diary.active ? "Desativar" : "Ativar"}</button></div></td>
            </tr>;
          })}</tbody>
        </table>
        {filteredDiaries.length === 0 && (diaries.length === 0
          ? <AccountingEmptyState compact icon="book" title="Ainda não há diários configurados" description="Crie um diário para organizar os lançamentos contabilísticos." action={{ label: "Criar primeiro diário", onClick: openNewDiary, primary: true }} />
          : <AccountingEmptyState compact icon="search" title="Nenhum diário encontrado" description="Altere o termo de pesquisa ou limpe-o para voltar a ver os diários." action={{ label: "Limpar pesquisa", onClick: () => setSearch("") }} />)}
      </div>
      <div className="account-footnote">Os diários pertencem à empresa e não podem ser eliminados; desative os que deixarem de ser utilizados. Os lançamentos históricos mantêm os dados originais.</div>
    </section>
    {selectedDiary && <FinanceDrawer className="accounting-journal-drawer" label={`Histórico do diário ${selectedDiary.name}`} onClose={() => setSelectedDiaryId(null)}>
      <div className="finance-drawer-header">
        <div><span className="eyebrow">CONTABILIDADE · {selectedDiary.code}</span><h2>{selectedDiary.name}</h2><p>{selectedDiary.description}</p></div>
        <button type="button" className="icon-button" onClick={() => setSelectedDiaryId(null)} aria-label="Fechar histórico do diário"><Icon name="close" size={20} /></button>
      </div>
      <div className="accounting-journal-drawer-summary">
        <span><strong>{diaryEntries.length}</strong> {diaryEntries.length === 1 ? "lançamento" : "lançamentos"}</span>
        <span>{selectedDiary.type} · {selectedDiary.active ? "Ativo" : "Inativo"}</span>
      </div>
      {diaryEntries.length === 0 ? <AccountingEmptyState compact icon="receipt" title="Sem lançamentos neste diário" description="Os movimentos associados a este diário aparecerão aqui." /> : <div className="journal-content-entries">
        {diaryEntries.map((entry) => {
          const debitTotal = entry.lines.reduce((total, line) => total + lineAmount(line.debit), 0);
          const creditTotal = entry.lines.reduce((total, line) => total + lineAmount(line.credit), 0);
          const statusLabel = entry.status === "Rascunho" ? "Rascunho" : entry.reversalOf ? "Estorno" : entry.reversedBy ? "Estornado" : "Contabilizado";
          return <article className="journal-content-entry" key={entry.id}>
            <div className="journal-content-entry-heading">
              <div><span className="account-code">{entry.documentNumber}</span><h3>{entry.description || "Sem descrição"}</h3><p>{formatDate(entry.date)}{entry.sourceDocument ? ` · ${entry.sourceDocument}` : ""}{entry.reference ? ` · Ref. ${entry.reference}` : ""}</p></div>
              <span className={entry.status === "Rascunho" ? "draft-status" : "category-status status-active"}>{statusLabel}</span>
            </div>
            <div className="table-scroll">
              <table className="data-table journal-content-table">
                <thead><tr><th>CONTA</th><th>DESCRIÇÃO</th><th>CENTRO DE CUSTO</th><th>CONTRAPARTE</th><th className="amount-cell">DÉBITO</th><th className="amount-cell">CRÉDITO</th></tr></thead>
                <tbody>{entry.lines.map((line) => {
                  const account = journalAccounts.find((item) => item.code === line.accountCode);
                  return <tr key={line.id}>
                    <td><span className="account-code">{line.accountCode || "—"}</span><small className="journal-management-description">{account?.name ?? "Conta não identificada"}</small></td>
                    <td>{line.description || "—"}</td>
                    <td>{line.costCenter || "—"}</td>
                    <td>{line.counterparty || "—"}</td>
                    <td className="amount-cell amount">{currencyExact(lineAmount(line.debit))}</td>
                    <td className="amount-cell amount">{currencyExact(lineAmount(line.credit))}</td>
                  </tr>;
                })}</tbody>
                <tfoot><tr><th colSpan={4}>Totais</th><th className="amount-cell">{currencyExact(debitTotal)}</th><th className="amount-cell">{currencyExact(creditTotal)}</th></tr></tfoot>
              </table>
            </div>
            {(entry.attachmentName || entry.sourceDocument) && <p className="journal-content-reference">{entry.attachmentName ? `Anexo: ${entry.attachmentName}` : `Documento: ${entry.sourceDocument}`}</p>}
          </article>;
        })}
      </div>}
      <div className="account-footnote">Histórico ordenado do mais recente para o mais antigo. Os rascunhos são apresentados separadamente dos lançamentos contabilizados.</div>
    </FinanceDrawer>}
    {modalOpen && <JournalConfigModal diaries={diaries} diary={editingDiary} onClose={() => { setModalOpen(false); setEditingDiary(null); }} onSave={saveDiary} />}
  </>;
}

const accountingViewCopy: Record<AccountingView, { context: string; title: string; description: string }> = {
  overview: { context: "PGC Angola", title: "Contabilidade", description: "Uma vista diária para lançar, consultar e confirmar que os movimentos estão equilibrados." },
  daybook: { context: "Diário contabilístico", title: "O dia, em ordem", description: "Segue os movimentos por data e consulta cada registo sem perder o contexto do diário." },
  accounts: { context: "PGC Angola · plano de contas", title: "Navegador PGC", description: "Encontra uma classe, acompanha os saldos e percebe onde cada movimento se regista." },
  review: { context: "Acompanhamento do exercício", title: "Revisão do exercício", description: "Confere o que já está registado e o que convém rever antes do fecho." },
  journals: { context: "Configuração contabilística", title: "Gestão de diários", description: "Configura os diários e as regras usadas nos lançamentos contabilísticos." },
  "trial-balance": { context: "Consulta contabilística", title: "Balancete de verificação", description: "Débitos, créditos e saldos por conta num mapa único, pronto para conferir." },
};

function AccountingPage({ userId, teamId, journalEntries, diaries, accounting, view, onViewChange, onSaveJournal, onReverseJournal, onSaveDiary, onToggleDiary }: { userId: string; teamId?: string; journalEntries: JournalEntry[]; diaries: AccountingJournal[]; accounting: AppSettings["accounting"]; view: AccountingView; onViewChange: (view: AccountingView) => void; onSaveJournal: (entry: JournalEntryPayload, draftId?: string) => string | null; onReverseJournal: (entryId: string) => string | null; onSaveDiary: (journal: AccountingJournalPayload, diaryId?: string) => void; onToggleDiary: (diaryId: string) => void }) {
  const journalAccounts = useContext(LedgerAccountsContext);
  const historyToggleRef = useRef<HTMLButtonElement>(null);
  const [accountSearch, setAccountSearch] = useState("");
  const [journalSearch, setJournalSearch] = useState("");
  const [journalStatusFilter, setJournalStatusFilter] = useState<"Todos" | "Rascunho" | "Contabilizado">("Todos");
  const [journalHistoryPage, setJournalHistoryPage] = useState(1);
  const [journalHistoryPageSize, setJournalHistoryPageSize] = useState(20);
  const [daybookDate, setDaybookDate] = useState(() => journalEntries.reduce((latest, entry) => entry.status === "Contabilizado" && entry.date > latest ? entry.date : latest, "") || getLocalDateString());
  const [daybookJournalFilter, setDaybookJournalFilter] = useState("Todos");
  const [daybookStatusFilter, setDaybookStatusFilter] = useState<"Todos" | "Rascunho" | "Contabilizado">("Todos");
  const [selectedDaybookEntryId, setSelectedDaybookEntryId] = useState<string | null>(null);
  const [selectedClassCode, setSelectedClassCode] = useState("4");
  const [trialClassFilter, setTrialClassFilter] = useState("Todas");
  const [trialSearch, setTrialSearch] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState<DraftJournalEntry | null>(null);
  const [newEntryInitialDate, setNewEntryInitialDate] = useState<string>();
  const [entryToReverse, setEntryToReverse] = useState<PostedJournalEntry | null>(null);
  const [reverseError, setReverseError] = useState("");
  const normalizedSearch = normalizeSearchText(accountSearch.trim());
  const normalizedJournalSearch = normalizeSearchText(journalSearch.trim());
  const normalizedTrialSearch = normalizeSearchText(trialSearch.trim());
  const postedEntries = journalEntries.filter((entry): entry is PostedJournalEntry => entry.status === "Contabilizado");
  const exerciseEntries = journalEntries.filter((entry) => entry.date >= accounting.exerciseStart && entry.date <= accounting.exerciseEnd);
  const exercisePostedEntries = exerciseEntries.filter((entry): entry is PostedJournalEntry => entry.status === "Contabilizado");
  const exerciseDraftEntries = exerciseEntries.filter((entry): entry is DraftJournalEntry => entry.status === "Rascunho");
  const exerciseDebits = exercisePostedEntries.reduce((total, entry) => total + entry.lines.reduce((sum, line) => sum + line.debit, 0), 0);
  const exerciseCredits = exercisePostedEntries.reduce((total, entry) => total + entry.lines.reduce((sum, line) => sum + line.credit, 0), 0);
  const exerciseBalanced = Math.round(exerciseDebits * 100) === Math.round(exerciseCredits * 100);
  const exerciseFinanceEntries = exercisePostedEntries.filter((entry) => entry.financeOrigin);
  const exerciseFinanceEntriesWithoutReference = exerciseFinanceEntries.filter((entry) => !entry.sourceDocument.trim());
  const visibleJournalEntries = [...journalEntries]
    .filter((entry) => (journalStatusFilter === "Todos" || entry.status === journalStatusFilter)
      && normalizeSearchText(`${entry.documentNumber} ${entry.date} ${entry.description} ${entry.journal} ${entry.sourceDocument ?? ""}`).includes(normalizedJournalSearch))
    .sort((left, right) => right.date.localeCompare(left.date));
  const journalHistoryPageCount = Math.max(1, Math.ceil(visibleJournalEntries.length / journalHistoryPageSize));
  const displayedJournalHistoryPage = Math.min(journalHistoryPage, journalHistoryPageCount);
  const journalHistoryPageStart = visibleJournalEntries.length === 0 ? 0 : (displayedJournalHistoryPage - 1) * journalHistoryPageSize + 1;
  const journalHistoryPageEnd = Math.min(displayedJournalHistoryPage * journalHistoryPageSize, visibleJournalEntries.length);
  const pageJournalEntries = visibleJournalEntries.slice(
    (displayedJournalHistoryPage - 1) * journalHistoryPageSize,
    displayedJournalHistoryPage * journalHistoryPageSize,
  );
  const accountBalances = useMemo(() => {
    const balances = new Map(journalAccounts.map((account) => [account.code, { debit: 0, credit: 0 }]));
    for (const entry of journalEntries) {
      if (entry.status !== "Contabilizado") continue;
      for (const line of entry.lines) {
        const balance = balances.get(line.accountCode);
        if (balance) {
          balance.debit += line.debit;
          balance.credit += line.credit;
        }
      }
    }
    return balances;
  }, [journalAccounts, journalEntries]);
  const exerciseAccountBalances = useMemo(() => {
    const balances = new Map(journalAccounts.map((account) => [account.code, { debit: 0, credit: 0 }]));
    for (const entry of journalEntries) {
      if (entry.status !== "Contabilizado" || entry.date < accounting.exerciseStart || entry.date > accounting.exerciseEnd) continue;
      for (const line of entry.lines) {
        const balance = balances.get(line.accountCode);
        if (balance) {
          balance.debit += line.debit;
          balance.credit += line.credit;
        }
      }
    }
    return balances;
  }, [journalAccounts, journalEntries, accounting.exerciseStart, accounting.exerciseEnd]);
  const trialRows = journalAccounts.map((account) => {
    const balance = exerciseAccountBalances.get(account.code) ?? { debit: 0, credit: 0 };
    const net = balance.debit - balance.credit;
    return { ...account, ...balance, debitBalance: Math.max(net, 0), creditBalance: Math.max(-net, 0) };
  }).filter((account) => account.debit > 0 || account.credit > 0);
  const visibleTrialRows = trialRows.filter((account) => (trialClassFilter === "Todas" || account.classCode === trialClassFilter)
    && normalizeSearchText(`${account.code} ${account.name}`).includes(normalizedTrialSearch));
  const visibleTrialTotals = visibleTrialRows.reduce((totals, account) => ({
    debit: totals.debit + account.debit,
    credit: totals.credit + account.credit,
    debitBalance: totals.debitBalance + account.debitBalance,
    creditBalance: totals.creditBalance + account.creditBalance,
  }), { debit: 0, credit: 0, debitBalance: 0, creditBalance: 0 });
  const daybookEntries = journalEntries.filter((entry) => entry.date === daybookDate
    && (daybookJournalFilter === "Todos" || entry.journalId === daybookJournalFilter)
    && (daybookStatusFilter === "Todos" || entry.status === daybookStatusFilter))
    .sort((left, right) => left.entryNumber - right.entryNumber || left.journalCode.localeCompare(right.journalCode));
  const selectedDaybookEntry = daybookEntries.find((entry) => entry.id === selectedDaybookEntryId) ?? null;
  const totalDebits = postedEntries.reduce((total, entry) => total + entry.lines.reduce((sum, line) => sum + line.debit, 0), 0);
  const totalCredits = postedEntries.reduce((total, entry) => total + entry.lines.reduce((sum, line) => sum + line.credit, 0), 0);
  const journalsBalanced = Math.round(totalDebits * 100) === Math.round(totalCredits * 100);
  const recentEntries = [...postedEntries].sort((left, right) => right.date.localeCompare(left.date)).slice(0, 5);
  const recentDiaries = diaries.filter((diary) => diary.active).map((diary) => {
    const entries = postedEntries.filter((entry) => entry.journalId === diary.id);
    return {
      ...diary,
      entryCount: entries.length,
      lastEntryDate: entries.reduce((latest, entry) => entry.date > latest ? entry.date : latest, ""),
    };
  }).sort((left, right) => right.lastEntryDate.localeCompare(left.lastEntryDate)).slice(0, 3);
  const classRows = accountClasses.map((accountClass) => {
    const children = journalAccounts.filter((account) => account.classCode === accountClass.code && account.active);
    const debit = children.reduce((total, account) => total + (accountBalances.get(account.code)?.debit ?? 0), 0);
    const credit = children.reduce((total, account) => total + (accountBalances.get(account.code)?.credit ?? 0), 0);
    const net = debit - credit;
    return { ...accountClass, children, balance: Math.abs(net), nature: net > 0 ? "Devedora" : net < 0 ? "Credora" : "Sem saldo" };
  }).filter((accountClass) => {
    const classMatches = normalizeSearchText(`${accountClass.code} ${accountClass.name}`).includes(normalizedSearch);
    return !normalizedSearch || classMatches || accountClass.children.some((account) => normalizeSearchText(`${account.code} ${account.name}`).includes(normalizedSearch));
  });
  const selectedClass = classRows.find((accountClass) => accountClass.code === selectedClassCode) ?? classRows[0] ?? null;
  const selectedClassAccounts = selectedClass?.children.filter((account) => !normalizedSearch
    || normalizeSearchText(`${selectedClass.code} ${selectedClass.name}`).includes(normalizedSearch)
    || normalizeSearchText(`${account.code} ${account.name}`).includes(normalizedSearch)) ?? [];
  const openNewEntry = (initialDate?: string) => {
    setEditingDraft(null);
    setNewEntryInitialDate(initialDate);
    setModalOpen(true);
  };
  const openDraft = (entry: DraftJournalEntry) => {
    setEditingDraft(entry);
    setNewEntryInitialDate(undefined);
    setModalOpen(true);
  };
  const changeView = (nextView: AccountingView) => {
    setHistoryOpen(false);
    onViewChange(nextView);
  };
  const toggleHistory = () => {
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }
    setHistoryOpen(true);
  };
  useEffect(() => {
    if (historyOpen) historyToggleRef.current?.focus();
  }, [historyOpen]);
  const formatDate = (date: string) => date ? date.split("-").reverse().join("/") : "—";
  const formatLongDate = (date: string) => date ? new Date(`${date}T12:00:00`).toLocaleDateString("pt-AO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "—";
  const formatNumber = (entry: JournalEntry) => entry.documentNumber;
  const entryDebitTotal = (entry: JournalEntry) => entry.status === "Contabilizado"
    ? entry.lines.reduce((total, line) => total + line.debit, 0)
    : entry.lines.reduce((total, line) => total + (parseAmountInput(line.debit) ?? 0), 0);
  const renderEntryLine = (id: string, accountCode: string, debit: number, credit: number) => {
    const account = journalAccounts.find((item) => item.code === accountCode);
    return <div className="accounting-entry-line" key={id}><span><strong>{accountCode}</strong><small>{account?.name ?? "Conta não disponível"}</small></span><span><small>Débito</small><strong>{currencyExact(debit)}</strong></span><span><small>Crédito</small><strong>{currencyExact(credit)}</strong></span></div>;
  };
  const moveDaybookDate = (offset: number) => {
    const date = new Date(`${daybookDate}T12:00:00`);
    date.setDate(date.getDate() + offset);
    setDaybookDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
    setSelectedDaybookEntryId(null);
  };
  const openDraftsInDaybook = () => {
    const latestDraft = [...exerciseDraftEntries].sort((left, right) => right.date.localeCompare(left.date))[0];
    if (latestDraft) setDaybookDate(latestDraft.date);
    setDaybookStatusFilter("Rascunho");
    setDaybookJournalFilter("Todos");
    setSelectedDaybookEntryId(null);
    changeView("daybook");
  };
  const exportTrialBalance = () => downloadReportCsv(
    `kima-balancete-${accounting.fiscalYear}.csv`,
    ["Código", "Conta", "Débitos (AOA)", "Créditos (AOA)", "Saldo devedor (AOA)", "Saldo credor (AOA)"],
    visibleTrialRows.map((account) => [account.code, account.name, account.debit, account.credit, account.debitBalance, account.creditBalance]),
  );
  const canReverseEntry = (entry: PostedJournalEntry) => {
    const journal = diaries.find((item) => item.id === entry.journalId);
    return !entry.financeOrigin && Boolean(journal?.active && journal.manualAllowed);
  };
  const pageCopy = accountingViewCopy[view];

  return <>
    <div className="accounting-page-head">
      <div className="accounting-title-row">
        <div className="accounting-title-copy">
          <div className="accounting-context-line">
            <span className="accounting-context-mark" aria-hidden="true"><Icon name="book" size={15} /></span>
            <span className="accounting-context-name">{pageCopy.context}</span>
            <span className="accounting-context-divider" aria-hidden="true" />
            <span className="accounting-fiscal-year"><Icon name="calendar" size={13} />Exercício {accounting.fiscalYear}</span>
          </div>
          <h1 className="accounting-page-title" id="accounting-page-title">{pageCopy.title}</h1>
          <p className="accounting-page-description">{pageCopy.description}</p>
        </div>
        <div className="accounting-page-actions">
          <button ref={historyToggleRef} className="text-button accounting-history-link" type="button" aria-expanded={historyOpen} aria-controls="journal-history-panel" onClick={toggleHistory}><Icon name="receipt" size={16} /> {historyOpen ? "Fechar histórico" : "Ver histórico geral"}</button>
          <button className="button button-primary" onClick={() => openNewEntry()}><Icon name="plus" size={17} /> Novo lançamento</button>
        </div>
      </div>
      <div className="accounting-toolbar">
        <div className="accounting-tabs" role="tablist" aria-label="Vistas da contabilidade">
          <button type="button" role="tab" aria-selected={view === "overview"} onClick={() => changeView("overview")}><Icon name="grid" size={15} /> Visão geral</button>
          <button type="button" role="tab" aria-selected={view === "daybook"} onClick={() => changeView("daybook")}><Icon name="receipt" size={15} /> Diário</button>
          <button type="button" role="tab" aria-selected={view === "accounts"} onClick={() => changeView("accounts")}><Icon name="book" size={15} /> Plano de contas</button>
          <button type="button" role="tab" aria-selected={view === "review"} onClick={() => changeView("review")}><Icon name="check" size={15} /> Revisão</button>
          <button type="button" role="tab" aria-selected={view === "trial-balance"} onClick={() => changeView("trial-balance")}><Icon name="chart" size={15} /> Balancete</button>
          <button type="button" role="tab" aria-selected={view === "journals"} onClick={() => changeView("journals")}><Icon name="book" size={15} /> Gestão de diários</button>
        </div>
      </div>
    </div>
    <div className={`accounting-workspace${historyOpen ? " history-open" : ""}${view === "overview" ? " accounting-overview-workspace" : ""}${view === "daybook" || view === "review" ? " accounting-long-workspace" : ""}`}>
    {view === "overview" ? <section className="panel accounting-overview-panel">
      <div className="accounting-balance-banner">
        <div className="accounting-balance-copy"><span className={`accounting-balance-icon${postedEntries.length === 0 ? " is-empty" : journalsBalanced ? "" : " is-unbalanced"}`}><Icon name={postedEntries.length === 0 ? "chart" : journalsBalanced ? "check" : "close"} size={16} /></span><span><strong>{postedEntries.length === 0 ? "Ainda não há lançamentos contabilizados" : journalsBalanced ? "Débitos e créditos coincidem" : "Foi encontrada uma diferença"}</strong><small>{postedEntries.length} lançamento{postedEntries.length === 1 ? "" : "s"} contabilizado{postedEntries.length === 1 ? "" : "s"}</small></span></div>
        <div className="accounting-balance-amount"><small>Total de débitos = créditos</small><strong>{currency(totalDebits)}</strong></div>
      </div>
      <div className="accounting-overview-grid">
        <section className="accounting-recent-section" aria-labelledby="accounting-recent-title">
          <div className="panel-heading"><div><h2 id="accounting-recent-title">Movimentos recentes</h2><p>{recentEntries.length} lançamento{recentEntries.length === 1 ? "" : "s"} contabilizado{recentEntries.length === 1 ? "" : "s"}</p></div><button className="text-button" type="button" aria-expanded={historyOpen} aria-controls="journal-history-panel" onClick={toggleHistory}>Ver histórico completo</button></div>
          <div className={`table-scroll accounting-recent-table-scroll${recentEntries.length === 0 ? " accounting-empty-table" : ""}`}><table className="data-table accounting-recent-table"><thead><tr><th>DATA</th><th>LANÇAMENTO</th><th>DIÁRIO</th><th className="amount-cell">DÉBITO</th><th className="amount-cell">CRÉDITO</th><th>ESTADO</th></tr></thead><tbody>{recentEntries.map((entry) => {
            const debit = entry.lines.reduce((total, line) => total + line.debit, 0);
            const credit = entry.lines.reduce((total, line) => total + line.credit, 0);
            return <tr key={entry.id}><td>{formatDate(entry.date)}</td><td><strong className="account-title">{entry.description || "Sem descrição"}</strong><small className="journal-line-count">{formatNumber(entry)}{entry.sourceDocument ? ` · ${entry.sourceDocument}` : ""}</small></td><td>{entry.journal || "—"}</td><td className="amount-cell amount">{currency(debit)}</td><td className="amount-cell amount">{currency(credit)}</td><td>{entry.reversalOf ? <span className="draft-status">Estorno</span> : entry.reversedBy ? <span className="draft-status">Estornado</span> : <span className="category-status status-active"><i />Contabilizado</span>}</td></tr>;
          })}</tbody></table>{recentEntries.length === 0 && <AccountingEmptyState compact icon="receipt" title="Ainda não há lançamentos" description="Crie o primeiro lançamento para começar a alimentar o diário e o balancete." action={{ label: "Criar primeiro lançamento", onClick: () => openNewEntry(), primary: true }} />}</div>
          <p className="accounting-overview-note">Os lançamentos contabilizados são imutáveis. Para corrigir um registo, utilize o estorno.</p>
        </section>
        <aside className="accounting-overview-aside">
          <section className="accounting-quick-panel">
            <div className="panel-heading"><div><h2>Consultas</h2><p>Acesso rápido à estrutura contabilística</p></div></div>
            <button type="button" className="accounting-quick-row" onClick={() => changeView("accounts")}><span>Plano de contas</span><strong>{accountClasses.length} classes</strong></button>
            <button type="button" className="accounting-quick-row" onClick={() => changeView("journals")}><span>Diários ativos</span><strong>{diaries.filter((diary) => diary.active).length}</strong></button>
            <button type="button" className="accounting-quick-row" onClick={() => changeView("trial-balance")}><span>Balancete</span><strong className={`accounting-quick-status${postedEntries.length === 0 ? " is-empty" : journalsBalanced ? "" : " is-unbalanced"}`}>{postedEntries.length === 0 ? "Sem movimentos" : journalsBalanced ? "Equilibrado" : "Verificar"}</strong></button>
          </section>
          <section className="accounting-quick-panel">
            <div className="panel-heading"><div><h2>Diários recentes</h2><p>Atividade neste exercício</p></div><button className="text-button" type="button" onClick={() => changeView("journals")}>Ver diários</button></div>
            {recentDiaries.map((diary) => <div className="accounting-diary-row" key={diary.id}><span><strong className="account-code">{diary.code}</strong><span>{diary.name}</span></span><strong>{diary.entryCount.toString().padStart(2, "0")}</strong></div>)}
            {recentDiaries.length === 0 && <div className="accounting-overview-empty" role="status"><span className="accounting-overview-empty-mark"><Icon name="book" size={14} /></span><span>Não existem diários ativos.</span></div>}
          </section>
        </aside>
      </div>
    </section> : view === "daybook" ? <div className="accounting-daybook-grid">
      <section className="panel accounting-timeline-panel">
        <div className="panel-heading"><div><h2>{formatLongDate(daybookDate)}</h2><p>{daybookEntries.length} movimento{daybookEntries.length === 1 ? "" : "s"} neste dia</p></div><span className="accounting-daybook-count">{daybookEntries.length}</span></div>
        <div className="accounting-daybook-controls">
          <div className="accounting-date-switch"><button type="button" aria-label="Dia anterior" onClick={() => moveDaybookDate(-1)}>‹</button><FinanceDatePicker ariaLabel="Data do diário" value={daybookDate} onChange={(date) => { setDaybookDate(date); setSelectedDaybookEntryId(null); }} /><button type="button" aria-label="Dia seguinte" onClick={() => moveDaybookDate(1)}>›</button></div>
          <div className="accounting-filter-select"><SearchableSelect value={daybookJournalFilter} onChange={(value) => { setDaybookJournalFilter(value); setSelectedDaybookEntryId(null); }} ariaLabel="Filtrar por diário" portalMenu options={[{ value: "Todos", label: "Todos os diários" }, ...diaries.map((diary) => ({ value: diary.id, label: `${diary.code} · ${diary.name}` }))]} /></div>
          <div className="accounting-filter-select"><SearchableSelect value={daybookStatusFilter} onChange={(value) => { setDaybookStatusFilter(value as "Todos" | "Rascunho" | "Contabilizado"); setSelectedDaybookEntryId(null); }} ariaLabel="Filtrar por estado" portalMenu options={[{ value: "Todos", label: "Todos os estados" }, { value: "Contabilizado", label: "Contabilizados" }, { value: "Rascunho", label: "Rascunhos" }]} /></div>
        </div>
        <div className={`accounting-timeline-list${daybookEntries.length === 0 ? " has-empty" : ""}`}>
          {daybookEntries.map((entry) => {
            const debit = entryDebitTotal(entry);
            return <button type="button" className={`accounting-timeline-entry${selectedDaybookEntryId === entry.id ? " is-selected" : ""}`} key={entry.id} aria-pressed={selectedDaybookEntryId === entry.id} onClick={() => setSelectedDaybookEntryId(entry.id)}>
              <span className={`accounting-timeline-marker${entry.status === "Rascunho" ? " is-draft" : ""}`} />
              <span className="accounting-timeline-copy"><strong>{entry.description || "Sem descrição"}</strong><small>{entry.journalCode} · {formatNumber(entry)}</small></span>
              <span className="accounting-timeline-meta"><strong>{currency(debit)}</strong><small>{entry.status === "Rascunho" ? "Rascunho" : "Contabilizado"}</small></span>
            </button>;
          })}
          {daybookEntries.length === 0 && <AccountingEmptyState
            icon={journalEntries.length === 0 ? "receipt" : "calendar"}
            title={journalEntries.length === 0 ? "O diário ainda não tem movimentos" : "Sem movimentos nesta data"}
            description={journalEntries.length === 0 ? "Crie o primeiro lançamento. Os movimentos aparecerão aqui por data e diário." : "Consulte o histórico completo ou registe um lançamento nesta data."}
            action={journalEntries.length === 0
              ? { label: "Criar primeiro lançamento", onClick: () => openNewEntry(daybookDate), primary: true }
              : { label: "Ver histórico geral", onClick: toggleHistory }}
            secondaryAction={journalEntries.length > 0 ? { label: "Criar lançamento nesta data", onClick: () => openNewEntry(daybookDate), primary: true } : undefined}
          />}
        </div>
      </section>
      <section className="panel accounting-entry-detail">
        {selectedDaybookEntry ? <>
          <div className="accounting-entry-detail-head"><div><span>{selectedDaybookEntry.journalCode} · {formatNumber(selectedDaybookEntry)}</span><h2>{selectedDaybookEntry.description || "Sem descrição"}</h2><small>{selectedDaybookEntry.journal} · {formatDate(selectedDaybookEntry.date)}</small></div><span className={`accounting-entry-status${selectedDaybookEntry.status === "Rascunho" ? " is-draft" : ""}`}>{selectedDaybookEntry.status}</span></div>
          <div className="accounting-entry-document"><span>Documento de origem</span><strong>{selectedDaybookEntry.sourceDocument || "Sem documento associado"}</strong></div>
          <div className="accounting-entry-lines">
            <h3>Linhas contabilísticas</h3>
            {selectedDaybookEntry.status === "Contabilizado"
              ? selectedDaybookEntry.lines.map((line) => renderEntryLine(line.id, line.accountCode, line.debit, line.credit))
              : selectedDaybookEntry.lines.map((line) => renderEntryLine(line.id, line.accountCode, parseAmountInput(line.debit) ?? 0, parseAmountInput(line.credit) ?? 0))}
          </div>
          <div className="accounting-entry-detail-actions">
            {selectedDaybookEntry.status === "Rascunho" ? <button className="button button-primary" type="button" onClick={() => openDraft(selectedDaybookEntry)}>Continuar rascunho</button> : selectedDaybookEntry.reversalOf || selectedDaybookEntry.reversedBy ? <span className="journal-action-note">Este lançamento já está associado a um estorno.</span> : canReverseEntry(selectedDaybookEntry) ? <button className="button button-outline" type="button" onClick={() => { setReverseError(""); setEntryToReverse(selectedDaybookEntry); }}>Estornar lançamento</button> : <span className="journal-action-note">{selectedDaybookEntry.financeOrigin ? "Reverta este movimento na Tesouraria para manter os saldos ligados." : "O diário está inativo ou não permite estornos."}</span>}
          </div>
        </> : <div className="accounting-entry-detail-empty"><span className="accounting-entry-detail-empty-mark"><Icon name="receipt" size={20} /></span><strong>Nenhum lançamento selecionado</strong><p>Escolha um movimento na lista para consultar as contas e os valores.</p></div>}
      </section>
    </div> : view === "review" ? <div className="accounting-review-view">
      <section className="accounting-period-hero">
        <div><small>EXERCÍCIO CONTABILÍSTICO</small><h2>{accounting.fiscalYear} · {formatDate(accounting.exerciseStart)} a {formatDate(accounting.exerciseEnd)}</h2><p>Período configurado para a empresa</p></div>
        <div className="accounting-period-total"><span>Movimento contabilizado por lado</span><strong>{currency(exerciseDebits)}</strong><em className={exercisePostedEntries.length === 0 ? "is-empty" : exerciseBalanced ? "is-ok" : "is-attention"}>{exercisePostedEntries.length === 0 ? "Sem lançamentos contabilizados" : exerciseBalanced ? "Débitos = créditos" : "Diferença encontrada"}</em></div>
      </section>
      <div className="accounting-review-grid">
        <section className="panel accounting-review-checks">
          <div className="panel-heading"><div><h2>Pontos de revisão</h2><p>Verificações úteis para preparar o fecho</p></div><span className="accounting-review-count">4 verificações</span></div>
          <div className="accounting-review-item">
            <span className={`accounting-review-icon${exercisePostedEntries.length === 0 ? " is-empty" : exerciseBalanced ? " is-ok" : " is-attention"}`}><Icon name={exercisePostedEntries.length === 0 ? "chart" : exerciseBalanced ? "check" : "close"} size={14} /></span>
            <span className="accounting-review-copy"><strong>Equilíbrio dos lançamentos</strong><small>{exercisePostedEntries.length === 0 ? "Ainda não há movimentos contabilizados neste exercício." : exerciseBalanced ? "Total de débitos igual ao total de créditos." : `Diferença de ${currencyExact(Math.abs(exerciseDebits - exerciseCredits))}.`}</small></span>
            <span className={`accounting-review-state${exercisePostedEntries.length === 0 ? " is-empty" : exerciseBalanced ? " is-ok" : " is-attention"}`}>{exercisePostedEntries.length === 0 ? "Sem dados" : exerciseBalanced ? "Em ordem" : "Rever"}</span>
          </div>
          <div className="accounting-review-item">
            <span className={`accounting-review-icon${diaries.some((diary) => diary.active) ? " is-ok" : " is-attention"}`}><Icon name={diaries.some((diary) => diary.active) ? "check" : "close"} size={14} /></span>
            <span className="accounting-review-copy"><strong>Diários ativos</strong><small>{diaries.filter((diary) => diary.active).length} diários disponíveis para registo.</small></span>
            <span className={`accounting-review-state${diaries.some((diary) => diary.active) ? " is-ok" : " is-attention"}`}>{diaries.some((diary) => diary.active) ? "Em ordem" : "Rever"}</span>
          </div>
          <div className="accounting-review-item">
            <span className={`accounting-review-icon${exerciseDraftEntries.length ? " is-attention" : " is-ok"}`}><Icon name={exerciseDraftEntries.length ? "close" : "check"} size={14} /></span>
            <span className="accounting-review-copy"><strong>Rascunhos por contabilizar</strong><small>Os rascunhos não alteram os saldos até serem contabilizados.</small></span>
            <button type="button" className={`accounting-review-state${exerciseDraftEntries.length ? " is-attention" : " is-ok"}`} onClick={openDraftsInDaybook} disabled={exerciseDraftEntries.length === 0}>{exerciseDraftEntries.length} rascunho{exerciseDraftEntries.length === 1 ? "" : "s"}</button>
          </div>
          <div className="accounting-review-item">
            <span className={`accounting-review-icon${exerciseFinanceEntries.length === 0 ? " is-empty" : exerciseFinanceEntriesWithoutReference.length ? " is-attention" : " is-ok"}`}><Icon name={exerciseFinanceEntries.length === 0 ? "chart" : exerciseFinanceEntriesWithoutReference.length ? "close" : "check"} size={14} /></span>
            <span className="accounting-review-copy"><strong>Origem dos movimentos financeiros</strong><small>{exerciseFinanceEntries.length === 0 ? "Não há lançamentos originados na Tesouraria neste exercício." : `${exerciseFinanceEntries.length - exerciseFinanceEntriesWithoutReference.length} de ${exerciseFinanceEntries.length} lançamentos com documento associado.`}</small></span>
            <span className={`accounting-review-state${exerciseFinanceEntries.length === 0 ? " is-empty" : exerciseFinanceEntriesWithoutReference.length ? " is-attention" : " is-ok"}`}>{exerciseFinanceEntries.length === 0 ? "Sem dados" : exerciseFinanceEntriesWithoutReference.length ? "Rever" : "Em ordem"}</span>
          </div>
          <p className="account-footnote">Esta vista apoia a revisão do exercício. Não substitui a validação do contabilista nem uma declaração contabilística oficial.</p>
        </section>
        <aside className="accounting-review-side">
          <section className="panel accounting-review-summary">
            <div className="panel-heading"><div><h2>Resumo do balancete</h2><p>Acumulado do exercício ativo</p></div><button className="text-button" type="button" onClick={() => changeView("trial-balance")}>Consultar</button></div>
            <div className="accounting-review-total-row"><span>Total de débitos</span><strong>{currencyExact(exerciseDebits)}</strong></div>
            <div className="accounting-review-total-row"><span>Total de créditos</span><strong>{currencyExact(exerciseCredits)}</strong></div>
            <div className="accounting-review-total-row"><span>Diferença</span><strong className={exerciseBalanced ? "is-ok" : "is-attention"}>{currencyExact(Math.abs(exerciseDebits - exerciseCredits))}</strong></div>
          </section>
          <div className="accounting-period-hint"><strong>Próximo passo</strong><p>Confira os documentos de origem e os saldos por conta antes de avançar com o fecho do exercício.</p></div>
        </aside>
      </div>
    </div> : view === "journals" ? <JournalManagement diaries={diaries} entries={journalEntries} onSaveDiary={onSaveDiary} onToggleDiary={onToggleDiary} /> : view === "accounts" ? <section className="panel accounting-chart-panel">
      <div className="accounting-pgc-strip"><span className="accounting-pgc-seal">PGC</span><span className="accounting-pgc-copy"><strong>Plano Geral de Contabilidade</strong><small>Angola · Decreto n.º 82/01 · saldos de movimentos contabilizados</small></span><label className="account-search"><Icon name="search" size={16} /><input placeholder="Pesquisar código ou designação" aria-label="Pesquisar contas por código ou designação" value={accountSearch} onChange={(event) => setAccountSearch(event.target.value)} /></label></div>
      <div className="accounting-chart-grid">
        {classRows.length === 0 ? <AccountingEmptyState
          icon="search"
          title="Nenhuma classe encontrada"
          description="Altere o código ou a designação da pesquisa, ou limpe-a para voltar a ver o plano de contas."
          action={{ label: "Limpar pesquisa", onClick: () => setAccountSearch("") }}
        /> : <>
          <nav className="accounting-class-list" aria-label="Classes do plano de contas">
            <h2>Classes do PGC</h2>
            {classRows.map((accountClass) => {
              const active = selectedClass?.code === accountClass.code;
              return <button type="button" className={`accounting-class-item${active ? " is-active" : ""}`} key={accountClass.code} aria-current={active ? "true" : undefined} onClick={() => setSelectedClassCode(accountClass.code)}>
                <span className="accounting-class-number">{accountClass.code}</span><span className="accounting-class-name">{accountClass.name}</span><span className="accounting-class-sum">{currency(accountClass.balance)}</span>
              </button>;
            })}
          </nav>
          <section className="accounting-accounts-detail">
            {selectedClass ? <>
              <div className="accounting-accounts-detail-head"><p>Classe {selectedClass.code} <span aria-hidden="true">/</span> {selectedClass.name}</p><div className="panel-heading"><div><h2>Contas da classe</h2><p>{selectedClassAccounts.length} conta{selectedClassAccounts.length === 1 ? "" : "s"} analítica{selectedClassAccounts.length === 1 ? "" : "s"} e respetivos saldos</p></div><span className={`nature-pill${selectedClass.nature === "Credora" ? " nature-credit" : ""}`}>{selectedClass.nature}</span></div></div>
              <div className={`table-scroll accounting-accounts-table-scroll${selectedClassAccounts.length === 0 ? " accounting-empty-table" : ""}`}><table className="data-table"><thead><tr><th>CÓDIGO</th><th>DESIGNAÇÃO</th><th>NATUREZA</th><th className="amount-cell">SALDO ATUAL</th></tr></thead><tbody>{selectedClassAccounts.map((account) => {
                const balance = accountBalances.get(account.code) ?? { debit: 0, credit: 0 };
                const net = balance.debit - balance.credit;
                return <tr key={account.code}><td><span className="account-code">{account.code}</span></td><td><strong className="account-title">{account.name}</strong></td><td><span className={`nature-pill ${account.nature === "Credora" ? "nature-credit" : ""}`}>{account.nature}</span></td><td className="amount-cell amount">{currency(Math.abs(net))}</td></tr>;
              })}</tbody></table>{selectedClassAccounts.length === 0 && <AccountingEmptyState compact
                icon={normalizedSearch ? "search" : "book"}
                title={normalizedSearch ? "Nenhuma conta encontrada" : "Sem contas analíticas nesta classe"}
                description={normalizedSearch ? "Não há contas nesta classe que correspondam à pesquisa." : "Esta classe não tem contas analíticas para consultar."}
                action={normalizedSearch ? { label: "Limpar pesquisa", onClick: () => setAccountSearch("") } : undefined}
              />}</div>
              <p className="account-footnote">Os saldos apresentados consideram apenas lançamentos contabilizados. A estrutura das subcontas deve ser validada por um contabilista.</p>
            </> : <AccountingEmptyState compact icon="book" title="Selecione uma classe" description="As contas e os saldos da classe escolhida aparecerão aqui." />}
          </section>
        </>}
      </div>
    </section> : <section className="panel accounts-panel trial-balance-panel accounting-trial-panel">
      <div className="panel-heading"><div><h2>Balancete acumulado</h2><p>{formatDate(accounting.exerciseStart)} a {formatDate(accounting.exerciseEnd)} · Kwanza (AOA)</p></div><div className="accounting-trial-actions"><span className={`balanced-status${exercisePostedEntries.length === 0 ? " is-empty" : exerciseBalanced ? "" : " journal-unbalanced"}`}><Icon name={exercisePostedEntries.length === 0 ? "chart" : exerciseBalanced ? "check" : "close"} size={14} /> {exercisePostedEntries.length === 0 ? "Sem movimentos" : exerciseBalanced ? "Mapa equilibrado" : "Diferença encontrada"}</span><button type="button" className="button button-outline" onClick={exportTrialBalance}><Icon name="download" size={15} /> Exportar CSV</button></div></div>
      <div className="accounting-trial-controls">
        <div className="accounting-filter-select"><SearchableSelect value={trialClassFilter} onChange={setTrialClassFilter} ariaLabel="Filtrar balancete por classe" portalMenu options={[{ value: "Todas", label: "Todas as classes" }, ...accountClasses.map((accountClass) => ({ value: accountClass.code, label: `Classe ${accountClass.code} · ${accountClass.name}` }))]} /></div>
        <label className="accounting-trial-search"><Icon name="search" size={15} /><input type="search" aria-label="Pesquisar conta no balancete" placeholder="Pesquisar código ou conta" value={trialSearch} onChange={(event) => setTrialSearch(event.target.value)} /></label>
      </div>
      <div className={`table-scroll${visibleTrialRows.length === 0 ? " accounting-empty-table" : ""}`}><table className="data-table trial-balance-table"><thead><tr><th>CÓDIGO</th><th>DESIGNAÇÃO</th><th className="amount-cell">DÉBITOS</th><th className="amount-cell">CRÉDITOS</th><th className="amount-cell">SALDO DEVEDOR</th><th className="amount-cell">SALDO CREDOR</th></tr></thead><tbody>{visibleTrialRows.map((account) => <tr key={account.code}><td><span className="account-code">{account.code}</span></td><td><strong className="account-title">{account.name}</strong></td><td className="amount-cell amount">{currencyExact(account.debit)}</td><td className="amount-cell amount">{currencyExact(account.credit)}</td><td className="amount-cell amount">{account.debitBalance ? currencyExact(account.debitBalance) : "—"}</td><td className="amount-cell amount">{account.creditBalance ? currencyExact(account.creditBalance) : "—"}</td></tr>)}</tbody>{visibleTrialRows.length > 0 && <tfoot><tr><th colSpan={2}>Totais filtrados</th><th className="amount-cell">{currencyExact(visibleTrialTotals.debit)}</th><th className="amount-cell">{currencyExact(visibleTrialTotals.credit)}</th><th className="amount-cell">{currencyExact(visibleTrialTotals.debitBalance)}</th><th className="amount-cell">{currencyExact(visibleTrialTotals.creditBalance)}</th></tr></tfoot>}</table>{visibleTrialRows.length === 0 && (trialRows.length === 0
        ? <AccountingEmptyState compact icon="chart" title="Ainda não há saldos contabilizados" description="O balancete será preenchido com os movimentos contabilizados neste exercício." action={{ label: "Criar primeiro lançamento", onClick: () => openNewEntry(), primary: true }} />
        : <AccountingEmptyState compact icon="search" title="Nenhuma conta corresponde aos filtros" description="Altere a pesquisa ou a classe selecionada, ou limpe os filtros para voltar a ver o balancete." action={{ label: "Limpar filtros", onClick: () => { setTrialSearch(""); setTrialClassFilter("Todas"); } }} />)}</div>
      <div className="account-footnote">Os saldos devedores e credores apresentam-se separados por natureza. A diferença do exercício é {currencyExact(Math.abs(exerciseDebits - exerciseCredits))}.</div>
    </section>}
    <section className="panel journal-history-panel" id="journal-history-panel">
      <div className="panel-heading"><div><h2>Histórico de lançamentos</h2><p>{journalEntries.length} lançamentos · Rascunhos não alteram saldos</p></div></div>
      <div className="journal-history-toolbar">
        <span>{visibleJournalEntries.length} de {journalEntries.length} lançamentos</span>
        <label className="journal-history-search"><Icon name="search" size={15} /><input type="search" placeholder="Pesquisar número, descrição ou diário..." value={journalSearch} onChange={(event) => { setJournalSearch(event.target.value); setJournalHistoryPage(1); }} /></label>
        <div className="journal-history-status"><span>Estado</span><SearchableSelect value={journalStatusFilter} onChange={(value) => { setJournalStatusFilter(value as "Todos" | "Rascunho" | "Contabilizado"); setJournalHistoryPage(1); }} ariaLabel="Filtrar histórico por estado" options={["Todos", "Rascunho", "Contabilizado"]} /></div>
        {visibleJournalEntries.length > 0 && (journalSearch || journalStatusFilter !== "Todos") && <button className="text-button" type="button" onClick={() => { setJournalSearch(""); setJournalStatusFilter("Todos"); setJournalHistoryPage(1); }}>Limpar filtros</button>}
      </div>
      <div className={`table-scroll${visibleJournalEntries.length === 0 ? " accounting-empty-table" : ""}`}><table className="data-table journal-history-table" id="journal-history-table"><thead><tr><th>NÚMERO</th><th>DATA</th><th>DESCRIÇÃO</th><th>DIÁRIO</th><th className="amount-cell">DÉBITOS</th><th className="amount-cell">CRÉDITOS</th><th>ESTADO</th><th>AÇÕES</th></tr></thead><tbody>{pageJournalEntries.map((entry) => {
        const posted = entry.status === "Contabilizado";
        const debit = posted ? entry.lines.reduce((total, line) => total + line.debit, 0) : 0;
        const credit = posted ? entry.lines.reduce((total, line) => total + line.credit, 0) : 0;
        const canReverse = entry.status === "Contabilizado" && canReverseEntry(entry);
        return <tr key={entry.id}><td><span className="account-code">{formatNumber(entry)}</span></td><td>{formatDate(entry.date)}</td><td><strong className="account-title">{entry.description || "Sem descrição"}</strong><small className="journal-line-count">{entry.lines.length} linhas{entry.sourceDocument ? ` · ${entry.sourceDocument}` : ""}</small></td><td>{entry.journal || "—"}</td><td className="amount-cell amount">{posted ? currency(debit) : "—"}</td><td className="amount-cell amount">{posted ? currency(credit) : "—"}</td><td>{entry.status === "Rascunho" ? <span className="draft-status">Rascunho</span> : entry.reversalOf ? <span className="draft-status">Estorno</span> : entry.reversedBy ? <span className="draft-status">Estornado</span> : <span className="category-status status-active"><i />Contabilizado</span>}</td><td>{entry.status === "Rascunho" ? <button className="category-toggle" onClick={() => openDraft(entry)}>Continuar</button> : entry.reversalOf || entry.reversedBy ? <span className="journal-action-note">Sem edição</span> : <button className="category-toggle" disabled={!canReverse} title={canReverse ? undefined : entry.financeOrigin ? "Reverta esta operação na Tesouraria para manter saldos e documentos sincronizados" : "Reative o diário para poder estornar este lançamento"} onClick={() => { setReverseError(""); setEntryToReverse(entry); }}>{canReverse ? "Estornar" : entry.financeOrigin ? "Movimento financeiro" : "Diário inativo"}</button>}</td></tr>;
      })}</tbody></table>{visibleJournalEntries.length === 0 && (journalEntries.length === 0
        ? <AccountingEmptyState compact icon="receipt" title="Ainda não existem lançamentos" description="Os movimentos contabilísticos e os rascunhos serão listados aqui." action={{ label: "Criar primeiro lançamento", onClick: () => openNewEntry(), primary: true }} />
        : <AccountingEmptyState compact icon="search" title="Nenhum lançamento encontrado" description="Altere a pesquisa ou o estado selecionado, ou limpe os filtros para voltar a ver o histórico." action={{ label: "Limpar filtros", onClick: () => { setJournalSearch(""); setJournalStatusFilter("Todos"); setJournalHistoryPage(1); } }} />)}</div>
      {journalHistoryPageCount > 1 && <div className="accounting-history-pagination">
        <div className="accounting-history-pagination-summary">
          <span>A mostrar <strong>{journalHistoryPageStart}–{journalHistoryPageEnd}</strong> de <strong>{visibleJournalEntries.length}</strong> lançamentos</span>
          <label>Itens por página:<SearchableSelect className="accounting-history-page-size" value={String(journalHistoryPageSize)} onChange={(value) => { setJournalHistoryPageSize(Number(value)); setJournalHistoryPage(1); }} ariaLabel="Lançamentos por página" portalMenu options={["10", "20", "50"]} /></label>
        </div>
        <nav className="accounting-history-pagination-controls" aria-label="Paginação do histórico de lançamentos" aria-controls="journal-history-table">
          <button type="button" aria-label="Página anterior" disabled={displayedJournalHistoryPage === 1} onClick={() => setJournalHistoryPage((page) => Math.max(1, page - 1))}>‹</button>
          <span>Página {displayedJournalHistoryPage} de {journalHistoryPageCount}</span>
          <button type="button" aria-label="Página seguinte" disabled={displayedJournalHistoryPage >= journalHistoryPageCount} onClick={() => setJournalHistoryPage((page) => Math.min(journalHistoryPageCount, page + 1))}>›</button>
        </nav>
      </div>}
      <div className="account-footnote">Lançamentos contabilizados são imutáveis; correcções são registadas por estorno. O estado e os números são demonstrativos e guardados apenas nesta sessão.</div>
    </section>
    </div>
    {modalOpen && <JournalEntryModal userId={userId} teamId={teamId} entries={journalEntries} diaries={diaries} draft={editingDraft} initialDate={newEntryInitialDate} accounting={accounting} onClose={() => { setModalOpen(false); setEditingDraft(null); setNewEntryInitialDate(undefined); }} onSave={(entry, draftId) => { const error = onSaveJournal(entry, draftId); if (!error) setJournalHistoryPage(1); return error; }} />}
    {entryToReverse && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEntryToReverse(null); }}><div className="modal reversal-modal" role="dialog" aria-modal="true" aria-labelledby="reverse-title"><div className="modal-header"><div><span className="eyebrow">CONTABILIDADE · ESTORNO</span><h2 id="reverse-title">Confirmar estorno</h2></div><button type="button" className="icon-button" onClick={() => setEntryToReverse(null)} aria-label="Fechar"><Icon name="close" size={20} /></button></div><p>Será criado um novo lançamento no diário <strong>{entryToReverse.journal}</strong>, com débitos e créditos invertidos, para <strong>{formatNumber(entryToReverse)} · {entryToReverse.description}</strong>. O original será mantido no histórico.</p>{reverseError && <div className="form-error">{reverseError}</div>}<div className="modal-actions"><button className="button button-outline" onClick={() => setEntryToReverse(null)}>Cancelar</button><button className="button button-primary" onClick={() => { const error = onReverseJournal(entryToReverse.id); if (error) { setReverseError(error); return; } setJournalHistoryPage(1); setEntryToReverse(null); }}>Confirmar estorno</button></div></div></div>}
  </>;
}

type FinanceAccountDraft = {
  name: string;
  kind: "Banco" | "Caixa";
  institution: string;
  accountNumber: string;
  iban: string;
  currency: "AOA";
  ledgerAccountCode: string;
  active: boolean;
  openingDate: string;
  openingBalance: number;
  openingCounterAccountCode: string;
};

function FinanceAccountModal({ account, onClose, onSave }: { account: FinanceAccount | null; onClose: () => void; onSave: (account: FinanceAccountDraft, accountId?: string) => string | null }) {
  useEscapeKey(onClose);
  const journalAccounts = useContext(LedgerAccountsContext);
  const [name, setName] = useState(account?.name ?? "");
  const [kind, setKind] = useState<"Banco" | "Caixa">(account?.kind ?? "Banco");
  const [institution, setInstitution] = useState(account?.institution ?? "");
  const [accountNumber, setAccountNumber] = useState(account?.accountNumber ?? "");
  const [iban, setIban] = useState(account?.iban ?? "");
  const [ledgerAccountCode, setLedgerAccountCode] = useState(account?.ledgerAccountCode ?? "4.1");
  const [active, setActive] = useState(account?.active ?? true);
  const [openingDate, setOpeningDate] = useState(getLocalDateString());
  const [openingBalance, setOpeningBalance] = useState("");
  const [openingCounterAccountCode, setOpeningCounterAccountCode] = useState("5.1");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return setError("Indique o nome da conta.");
    if (kind === "Banco" && !institution.trim()) return setError("Indique o nome do banco.");
    if (!journalAccounts.some((item) => item.code === ledgerAccountCode && item.classCode === "4" && item.active && item.postingAllowed)) return setError("Selecione uma conta ativa da classe 4 para associar à conta financeira.");
    const balance = account ? account.balance : parseAmountInput(openingBalance);
    if (balance === null || balance < 0) return setError("Indique um saldo inicial válido, igual ou superior a zero.");
    if (!account && !openingDate) return setError("Indique a data do saldo inicial.");
    if (!account && balance > 0 && (!journalAccounts.some((item) => item.code === openingCounterAccountCode && item.active && item.postingAllowed) || openingCounterAccountCode === ledgerAccountCode)) return setError("Selecione uma conta de contrapartida válida e diferente da conta financeira.");
    const result = onSave({
      name: name.trim(),
      kind,
      institution: institution.trim(),
      accountNumber: accountNumber.trim(),
      iban: iban.trim(),
      currency: "AOA",
      ledgerAccountCode,
      active,
      openingDate: account?.openingDate ?? openingDate,
      openingBalance: balance,
      openingCounterAccountCode,
    }, account?.id);
    if (result) setError(result);
  };

  return <div className="modal-backdrop finance-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal finance-modal finance-account-modal" role="dialog" aria-modal="true" aria-labelledby="finance-account-title">
    <div className="modal-header"><div><span className="eyebrow">TESOURARIA · CONTAS</span><h2 id="finance-account-title">{account ? "Editar conta financeira" : "Adicionar conta financeira"}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
    <form onSubmit={submit}>
      <div className="finance-form-grid"><label className="form-label">Tipo<SearchableSelect className="finance-modern-select" value={kind} onChange={(value) => { const nextKind = value as "Banco" | "Caixa"; setKind(nextKind); setLedgerAccountCode(nextKind === "Caixa" ? "4.2" : "4.1"); setError(""); }} ariaLabel="Tipo de conta financeira" options={["Banco", "Caixa"]} /></label><label className="form-label">Moeda<input value="AOA" readOnly /></label></div>
      <div className="finance-form-grid finance-account-details-grid">
        <label className="form-label">Nome da conta<input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="Ex.: Conta empresarial BFA" /></label>
        {kind === "Banco" && <>
          <label className="form-label">Instituição<input value={institution} onChange={(event) => { setInstitution(event.target.value); setError(""); }} placeholder="Ex.: Banco BFA" /></label>
          <label className="form-label">Número da conta<input value={accountNumber} onChange={(event) => { setAccountNumber(event.target.value); setError(""); }} placeholder="Número bancário" /></label>
          <label className="form-label">IBAN (opcional)<input value={iban} onChange={(event) => { setIban(event.target.value); setError(""); }} placeholder="AO06..." /></label>
        </>}
      </div>
      <div className="finance-form-grid finance-account-settings-grid">
        <label className="form-label">Conta contabilística · PGC<SearchableSelect value={ledgerAccountCode} onChange={(next) => { setLedgerAccountCode(next); setError(""); }} ariaLabel="Conta contabilística PGC" options={journalAccounts.filter((item) => item.classCode === "4" && item.active && item.postingAllowed).map((item) => ({ value: item.code, label: `${item.code} · ${item.name}` }))} /></label>
        <label className="form-label">Estado<SearchableSelect className="finance-modern-select" value={active ? "Ativa" : "Inativa"} onChange={(value) => setActive(value === "Ativa")} ariaLabel="Estado da conta financeira" options={["Ativa", "Inativa"]} /></label>
      </div>
      {account ? <div className="finance-opening-readonly">Saldo contabilístico atual <strong>{currency(account.balance)}</strong><small>O saldo é alterado por movimentos; não pode ser editado diretamente.</small></div> : <><div className="finance-form-grid"><label className="form-label">Saldo inicial (AOA)<input inputMode="decimal" value={openingBalance} onChange={(event) => { setOpeningBalance(event.target.value); setError(""); }} placeholder="0,00" /></label><label className="form-label">Data do saldo inicial<FinanceDatePicker value={openingDate} onChange={(value) => { setOpeningDate(value); setError(""); }} ariaLabel="Data do saldo inicial" /></label></div><label className="form-label finance-account-counterpart">Conta de contrapartida do saldo inicial<SearchableSelect value={openingCounterAccountCode} onChange={(next) => { setOpeningCounterAccountCode(next); setError(""); }} ariaLabel="Conta de contrapartida do saldo inicial" options={journalAccounts.filter((item) => item.active && item.postingAllowed && item.code !== ledgerAccountCode && item.classCode !== "4" && item.classCode !== "6" && item.classCode !== "7").map((item) => ({ value: item.code, label: `${item.code} · ${item.name}` }))} /><small className="field-hint">O saldo inicial gera um lançamento equilibrado entre a conta financeira e esta contrapartida.</small></label></>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> {account ? "Guardar alterações" : "Guardar conta"}</button></div>
    </form>
  </div></div>;
}

function FinanceTransferModal({ accounts, onClose, onTransfer }: { accounts: FinanceAccount[]; onClose: () => void; onTransfer: (sourceId: string, destinationId: string, amount: number, description: string, date: string, operationId: string) => string | null }) {
  useEscapeKey(onClose);
  const [sourceId, setSourceId] = useState(accounts[0]?.id ?? "");
  const [destinationId, setDestinationId] = useState(accounts[1]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("Transferência entre contas");
  const [date, setDate] = useState(getLocalDateString());
  const [error, setError] = useState("");
  const [operationId] = useState(() => createOperationId("transfer"));
  const parsedAmount = parseAmountInput(amount);
  const source = accounts.find((account) => account.id === sourceId);
  const destination = accounts.find((account) => account.id === destinationId);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = parseAmountInput(amount);
    if (!sourceId || !destinationId) return setError("São necessárias duas contas para transferir.");
    if (sourceId === destinationId) return setError("A conta de origem e destino devem ser diferentes.");
    if (parsedAmount === null || parsedAmount <= 0) return setError("Indique um valor superior a zero.");
    if (!description.trim()) return setError("Indique a descrição da transferência.");
    if (!date) return setError("Indique a data da transferência.");
    const result = onTransfer(sourceId, destinationId, parsedAmount, description.trim(), date, operationId);
    if (result) return setError(result);
    onClose();
  };

  return <div className="modal-backdrop finance-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal finance-modal finance-transfer-modal" role="dialog" aria-modal="true" aria-labelledby="finance-transfer-title">
    <div className="modal-header"><div><span className="eyebrow">TESOURARIA · MOVIMENTO INTERNO</span><h2 id="finance-transfer-title">Transferir entre contas</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
    <form onSubmit={submit}>
      <label className="form-label finance-transfer-source">Conta de origem<SearchableSelect value={sourceId} onChange={(next) => { setSourceId(next); setError(""); }} ariaLabel="Conta de origem" options={accounts.map((account) => ({ value: account.id, label: `${account.name} · ${currency(account.balance)}` }))} /></label>
      <label className="form-label finance-transfer-destination">Conta de destino<SearchableSelect value={destinationId} onChange={(next) => { setDestinationId(next); setError(""); }} ariaLabel="Conta de destino" options={accounts.map((account) => ({ value: account.id, label: `${account.name} · ${currency(account.balance)}` }))} /></label>
      <label className="form-label finance-transfer-amount">Valor da transferência (AOA)<input inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0,00" /></label>
      <label className="form-label finance-transfer-date">Data<FinanceDatePicker value={date} onChange={(value) => { setDate(value); setError(""); }} ariaLabel="Data da transferência" /></label>
      <label className="form-label finance-transfer-description">Descrição<input value={description} onChange={(event) => { setDescription(event.target.value); setError(""); }} /></label>
      {parsedAmount !== null && parsedAmount > 0 && <div className="finance-transfer-preview"><span>Saída de {source?.name ?? "origem"} <strong className="expense-amount">− {currencyExact(parsedAmount)}</strong></span><span>Entrada em {destination?.name ?? "destino"} <strong className="income-amount">+ {currencyExact(parsedAmount)}</strong></span></div>}
      <p className="finance-modal-note">A transferência gera movimentos emparelhados e um lançamento entre contas. Não representa receita ou despesa.</p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="arrows" size={16} /> Confirmar transferência</button></div>
    </form>
  </div></div>;
}

function FinanceSettlementModal({ due, accounts, onClose, onSettle }: { due: FinanceDue; accounts: FinanceAccount[]; onClose: () => void; onSettle: (dueId: string, accountId: string, amount: number, date: string, operationId: string) => string | null }) {
  useEscapeKey(onClose);
  const activeAccounts = accounts.filter((account) => account.active);
  const [accountId, setAccountId] = useState(activeAccounts[0]?.id ?? "");
  const remaining = Math.max(due.amount - due.paidAmount, 0);
  const [amount, setAmount] = useState(String(remaining));
  const [date, setDate] = useState(getLocalDateString());
  const [error, setError] = useState("");
  const [operationId] = useState(() => createOperationId("settlement"));
  const isPayable = due.direction === "A pagar";
  const title = isPayable ? "Registar pagamento" : "Registar recebimento";
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = parseAmountInput(amount);
    if (!accountId) return setError("Adicione e ative uma conta financeira antes de liquidar este vencimento.");
    if (parsedAmount === null || parsedAmount <= 0) return setError("Indique um valor superior a zero.");
    if (parsedAmount > remaining) return setError(`O valor não pode exceder o saldo pendente de ${currencyExact(remaining)}.`);
    if (!date) return setError("Indique a data do movimento.");
    const result = onSettle(due.id, accountId, parsedAmount, date, operationId);
    if (result) return setError(result);
    onClose();
  };

  return <div className="modal-backdrop finance-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal finance-modal finance-settlement-modal" role="dialog" aria-modal="true" aria-labelledby="finance-settlement-title">
    <div className="modal-header"><div><span className="eyebrow">TESOURARIA · {isPayable ? "PAGAMENTO" : "RECEBIMENTO"}</span><h2 id="finance-settlement-title">{title}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
    <div className="finance-settlement-summary"><strong>{due.title} · {due.documentNumber}</strong><span>Referência interna · {due.internalNumber ?? "—"}</span><span>{due.counterparty} · Vencimento {due.dueDate.split("-").reverse().join("/")}</span><span>Valor original {currencyExact(due.amount)} · Já liquidado {currencyExact(due.paidAmount)}</span><b className={isPayable ? "expense-amount" : "income-amount"}>Pendente {currencyExact(remaining)}</b></div>
    <form onSubmit={submit}>
      <label className="form-label finance-settlement-amount">Valor a {isPayable ? "pagar" : "receber"} (AOA)<input inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0,00" /></label>
      <label className="form-label finance-settlement-date">Data do movimento<FinanceDatePicker value={date} onChange={(value) => { setDate(value); setError(""); }} ariaLabel="Data do movimento" /></label>
      <label className="form-label finance-settlement-account">Conta {isPayable ? "de saída" : "de entrada"}<SearchableSelect value={accountId} onChange={(next) => { setAccountId(next); setError(""); }} ariaLabel="Conta do movimento" options={activeAccounts.map((account) => ({ value: account.id, label: `${account.name} · ${currency(account.balance)}` }))} /></label>
      <p className="finance-modal-note">A liquidação regista apenas o movimento financeiro e baixa a conta de {isPayable ? "fornecedores" : "clientes"}; não reconhece novamente o gasto ou rendimento.</p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> Confirmar {isPayable ? "pagamento" : "recebimento"}</button></div>
    </form>
  </div></div>;
}

type FinanceDueDraft = {
  direction: "A pagar" | "A receber";
  title: string;
  documentNumber: string;
  counterparty: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  counterAccountCode: string;
};

function FinanceDueModal({ direction, contacts, initialCounterparty = "", onClose, onSave }: { direction: "A pagar" | "A receber"; contacts: Contact[]; initialCounterparty?: string; onClose: () => void; onSave: (due: FinanceDueDraft, operationId: string) => string | null }) {
  useEscapeKey(onClose);
  const journalAccounts = useContext(LedgerAccountsContext);
  const [title, setTitle] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [counterparty, setCounterparty] = useState(initialCounterparty);
  const [issueDate, setIssueDate] = useState(getLocalDateString());
  const [dueDate, setDueDate] = useState(getLocalDateString());
  const [amount, setAmount] = useState("");
  const [counterAccountCode, setCounterAccountCode] = useState(direction === "A receber" ? "6.1" : "7.1");
  const [error, setError] = useState("");
  const [operationId] = useState(() => createOperationId("due"));
  const isReceivable = direction === "A receber";
  const counterpartyListId = `finance-counterparties-${isReceivable ? "receivable" : "payable"}`;
  const eligibleContacts = contacts.filter((contact) => contact.active && (contact.kind === "Ambos" || contact.kind === (isReceivable ? "Cliente" : "Fornecedor")));
  const validCounterAccounts = journalAccounts.filter((account) => account.active && account.postingAllowed && (isReceivable ? account.classCode === "6" : account.classCode === "2" || account.classCode === "7"));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = parseAmountInput(amount);
    if (!title.trim()) return setError("Indique a descrição do documento.");
    if (!documentNumber.trim()) return setError("Indique o número da fatura ou documento.");
    if (!counterparty.trim()) return setError(isReceivable ? "Indique o cliente." : "Indique o fornecedor.");
    if (!issueDate || !dueDate || dueDate < issueDate) return setError("O vencimento deve ser igual ou posterior à data de emissão.");
    if (parsedAmount === null || parsedAmount <= 0) return setError("Indique um valor superior a zero.");
    const result = onSave({ direction, title: title.trim(), documentNumber: documentNumber.trim(), counterparty: counterparty.trim(), issueDate, dueDate, amount: parsedAmount, counterAccountCode }, operationId);
    if (result) setError(result);
  };

  return <div className="modal-backdrop finance-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal finance-modal finance-due-create-modal" role="dialog" aria-modal="true" aria-labelledby="finance-due-create-title">
    <div className="modal-header"><div><span className="eyebrow">TESOURARIA · {isReceivable ? "CLIENTES" : "FORNECEDORES"}</span><h2 id="finance-due-create-title">{isReceivable ? "Registar valor a receber" : "Registar obrigação a pagar"}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
    <form onSubmit={submit}>
      <div className="finance-form-grid"><label className="form-label">Número do documento de origem *<input value={documentNumber} onChange={(event) => { setDocumentNumber(event.target.value); setError(""); }} placeholder={isReceivable ? "Ex.: FT 2026-001" : "Ex.: FR 001/2026"} /><small className="field-hint">A referência interna será gerada automaticamente ao registar.</small></label><label className="form-label">Valor total (AOA)<input inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0,00" /></label></div>
      <label className="form-label finance-due-title">Descrição<input value={title} onChange={(event) => { setTitle(event.target.value); setError(""); }} placeholder={isReceivable ? "Ex.: Prestação de serviços" : "Ex.: Compra de mercadorias"} /></label>
      <label className="form-label finance-due-counterparty">{isReceivable ? "Cliente" : "Fornecedor"}<input list={counterpartyListId} value={counterparty} onChange={(event) => { setCounterparty(event.target.value); setError(""); }} placeholder={isReceivable ? "Pesquisar ou indicar cliente" : "Pesquisar ou indicar fornecedor"} /><datalist id={counterpartyListId}>{eligibleContacts.map((contact) => <option value={contact.name} key={contact.id} />)}</datalist></label>
      <div className="finance-form-grid"><label className="form-label">Data de emissão<FinanceDatePicker value={issueDate} onChange={(value) => { setIssueDate(value); setError(""); }} ariaLabel="Data de emissão" /></label><label className="form-label">Data de vencimento<FinanceDatePicker value={dueDate} onChange={(value) => { setDueDate(value); setError(""); }} ariaLabel="Data de vencimento" /></label></div>
      <label className="form-label finance-due-account">Conta contabilística de {isReceivable ? "rendimento" : "gasto"}<SearchableSelect value={counterAccountCode} onChange={(next) => { setCounterAccountCode(next); setError(""); }} ariaLabel="Conta contabilística" options={validCounterAccounts.map((account) => ({ value: account.code, label: `${account.code} · ${account.name}` }))} /></label>
      <p className="finance-modal-note">O documento origina um lançamento equilibrado agora. Os pagamentos ou recebimentos posteriores apenas liquidam o saldo em aberto.</p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> Registar documento</button></div>
    </form>
  </div></div>;
}

function FinanceDirectMovementModal({ account, direction, onClose, onSave }: { account: FinanceAccount; direction: "Entrada" | "Saída"; onClose: () => void; onSave: (movement: { date: string; description: string; reference: string; amount: number; counterAccountCode: string }, operationId: string) => string | null }) {
  useEscapeKey(onClose);
  const journalAccounts = useContext(LedgerAccountsContext);
  const [date, setDate] = useState(getLocalDateString());
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");
  const [counterAccountCode, setCounterAccountCode] = useState(direction === "Entrada" ? "6.1" : "7.1");
  const [error, setError] = useState("");
  const [operationId] = useState(() => createOperationId("movement"));
  const accounts = journalAccounts.filter((item) => item.active && item.postingAllowed && item.classCode !== "3" && item.classCode !== "4");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = parseAmountInput(amount);
    if (!description.trim()) return setError("Indique a descrição do movimento.");
    if (!date) return setError("Indique a data do movimento.");
    if (parsedAmount === null || parsedAmount <= 0) return setError("Indique um valor superior a zero.");
    const result = onSave({ date, description: description.trim(), reference: reference.trim(), amount: parsedAmount, counterAccountCode }, operationId);
    if (result) setError(result);
  };
  const isInflow = direction === "Entrada";

  return <div className="modal-backdrop finance-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal finance-modal finance-direct-modal" role="dialog" aria-modal="true" aria-labelledby="finance-movement-title">
    <div className="modal-header"><div><span className="eyebrow">TESOURARIA · {isInflow ? "ENTRADA" : "SAÍDA"}</span><h2 id="finance-movement-title">Registar {isInflow ? "entrada" : "saída"} · {account.name}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
    <form onSubmit={submit}>
      <label className="form-label finance-direct-description">Descrição<input value={description} onChange={(event) => { setDescription(event.target.value); setError(""); }} placeholder="Ex.: Comissão bancária" /></label>
      <div className="finance-form-grid"><label className="form-label">Valor (AOA)<input inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0,00" /></label><label className="form-label">Data<FinanceDatePicker value={date} onChange={(value) => { setDate(value); setError(""); }} ariaLabel="Data do movimento" /></label></div>
      <label className="form-label finance-direct-reference">Documento / referência (opcional)<input value={reference} onChange={(event) => { setReference(event.target.value); setError(""); }} placeholder="Ex.: comprovativo ou extrato" /></label>
      <label className="form-label finance-direct-account">Conta de contrapartida · PGC<SearchableSelect value={counterAccountCode} onChange={(next) => { setCounterAccountCode(next); setError(""); }} ariaLabel="Conta de contrapartida PGC" options={accounts.map((item) => ({ value: item.code, label: `${item.code} · ${item.name}` }))} /></label>
      <p className="finance-modal-note">O movimento atualiza o saldo e cria um lançamento equilibrado. Use a liquidação para clientes/fornecedores e «Transferir» para movimentos entre contas.</p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> Guardar movimento</button></div>
    </form>
  </div></div>;
}

function FinanceDrawer({ className, label, onClose, children }: { className: string; label: string; onClose: () => void; children: ReactNode }) {
  useEscapeKey(onClose);
  return typeof document === "undefined" ? null : createPortal(<div className="finance-drawer-backdrop dashboard-aurora" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className={`finance-drawer ${className}`} role="dialog" aria-modal="true" aria-label={label}>{children}</aside>
  </div>, document.body);
}

function FinanceMovementsDrawer({ accounts, movements, journalEntries, initialAccountId, onClose }: { accounts: FinanceAccount[]; movements: FinanceMovement[]; journalEntries: JournalEntry[]; initialAccountId: string | null; onClose: () => void }) {
  const [accountFilter, setAccountFilter] = useState(initialAccountId ?? "all");
  const [typeFilter, setTypeFilter] = useState("Todos");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [period, setPeriod] = useState("Todo o período");
  const [search, setSearch] = useState("");
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(null);
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  const categories = Array.from(new Set(movements.map((movement) => movement.category)));
  const currentDate = getLocalDateString();
  const visibleMovements = movements.filter((movement) => {
    const movementYear = Number(movement.date.slice(0, 4));
    const currentYear = Number(currentDate.slice(0, 4));
    const movementMonth = Number(movement.date.slice(5, 7));
    const currentMonth = Number(currentDate.slice(5, 7));
    const inPeriod = period === "Todo o período"
      || (period === "Este mês" && movementYear === currentYear && movementMonth === currentMonth)
      || (period === "Este trimestre" && movementYear === currentYear && Math.floor((movementMonth - 1) / 3) === Math.floor((currentMonth - 1) / 3))
      || (period === "Este ano" && movementYear === currentYear);
    const matchesSearch = normalizeSearchText(`${movement.description} ${movement.reference}`).includes(normalizeSearchText(search.trim()));
    return (accountFilter === "all" || movement.accountId === accountFilter)
      && (typeFilter === "Todos" || movement.type === typeFilter || movement.direction === typeFilter)
      && (categoryFilter === "Todas" || movement.category === categoryFilter)
      && (statusFilter === "Todos" || (statusFilter === "Reconciliado" ? movement.reconciled : !movement.reconciled))
      && inPeriod
      && matchesSearch;
  }).sort((left, right) => right.date.localeCompare(left.date));
  const selectedAccount = accounts.find((account) => account.id === accountFilter) ?? null;
  const selectedMovement = movements.find((movement) => movement.id === selectedMovementId) ?? null;
  const selectedJournalEntry = selectedMovement?.journalEntryId ? journalEntries.find((entry) => entry.id === selectedMovement.journalEntryId) : null;

  return <FinanceDrawer className="finance-movements-drawer" label="Movimentos financeiros" onClose={onClose}>
    <div className="finance-drawer-header"><div><span className="eyebrow">TESOURARIA · EXTRATO</span><h2>Movimentos financeiros</h2><p>{selectedAccount ? `${selectedAccount.name} · ${selectedAccount.detail}` : "Consulte e filtre os movimentos das contas financeiras."}</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
    {selectedAccount && <div className="finance-drawer-account-summary"><div className={`bank-logo ${selectedAccount.tone}`}>{selectedAccount.icon}</div><div><strong>{selectedAccount.name}</strong><span>PGC {selectedAccount.ledgerAccountCode} · {selectedAccount.active ? "Ativa" : "Inativa"}</span></div><div className="finance-drawer-account-balance"><span>Saldo contabilístico</span><strong>{currency(selectedAccount.balance)}</strong></div></div>}
    <div className="finance-movement-filters">
      <label className="form-label">Conta<SearchableSelect value={accountFilter} onChange={setAccountFilter} ariaLabel="Filtrar movimentos por conta" options={[{ value: "all", label: "Todas as contas" }, ...accounts.map((account) => ({ value: account.id, label: `${account.name}${account.active ? "" : " (inativa)"}` }))]} /></label>
      <div className="form-label">Período<PeriodSelect value={period} options={financePeriodOptions} onChange={setPeriod} ariaLabel="Período dos movimentos" /></div>
      <label className="form-label">Tipo<SearchableSelect className="finance-modern-select" value={typeFilter} onChange={setTypeFilter} ariaLabel="Tipo de movimento" options={["Todos", "Entrada", "Saída", "Transferência", "Pagamento", "Recebimento", "Saldo inicial"]} /></label>
      <label className="form-label">Categoria<SearchableSelect value={categoryFilter} onChange={setCategoryFilter} ariaLabel="Filtrar movimentos por categoria" options={["Todas", ...categories]} /></label>
      <label className="form-label">Estado<SearchableSelect className="finance-modern-select" value={statusFilter} onChange={setStatusFilter} ariaLabel="Estado de reconciliação" options={["Todos", "Reconciliado", "Pendente de reconciliação"]} /></label>
      <label className="form-label finance-movement-search">Pesquisar<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Descrição ou referência..." /></label>
    </div>
    <div className="table-scroll"><table className="data-table finance-movements-table"><thead><tr><th>DATA</th><th>MOVIMENTO</th><th>CONTA</th><th>TIPO</th><th>ESTADO</th><th className="amount-cell">VALOR</th></tr></thead><tbody>{visibleMovements.map((movement) => <tr key={movement.id}><td>{movement.date.split("-").reverse().join("/")}</td><td><button className="finance-movement-link" onClick={() => setSelectedMovementId((current) => current === movement.id ? null : movement.id)}>{movement.description}</button></td><td>{accountNames.get(movement.accountId) ?? "Conta removida"}</td><td>{movement.type}</td><td><span className={`reconciliation-status ${movement.reconciled ? "is-reconciled" : ""}`}>{movement.reconciled ? "Reconciliado" : "Pendente"}</span></td><td className={`amount-cell amount ${movement.direction === "Entrada" ? "income-amount" : "expense-amount"}`}>{movement.direction === "Entrada" ? "+" : "−"} {currencyExact(movement.amount)}</td></tr>)}</tbody></table>{visibleMovements.length === 0 && <div className="empty-report">Nenhum movimento corresponde aos filtros.</div>}</div>
    {selectedMovement && <div className="finance-movement-detail"><div><strong>{selectedMovement.description}</strong><button className="icon-button" onClick={() => setSelectedMovementId(null)} aria-label="Fechar detalhes"><Icon name="close" size={16} /></button></div><p>{accountNames.get(selectedMovement.accountId) ?? "Conta removida"} · {selectedMovement.date.split("-").reverse().join("/")}</p><div className="finance-movement-detail-grid"><span>Categoria<strong>{selectedMovement.category}</strong></span><span>Referência<strong>{selectedMovement.reference || "—"}</strong></span><span>Documento de origem<strong>{selectedMovement.reference || "—"}</strong></span><span>Lançamento contabilístico<strong>{selectedJournalEntry?.documentNumber ?? "Sem lançamento associado"}</strong></span></div></div>}
    <div className="account-footnote">Os movimentos incluem dados demonstrativos e operações registadas nesta sessão.</div>
  </FinanceDrawer>;
}

function FinanceDueDrawer({ due, accounts, movements, journalEntries, onClose, onSettle }: {
  due: FinanceDue;
  accounts: FinanceAccount[];
  movements: FinanceMovement[];
  journalEntries: JournalEntry[];
  onClose: () => void;
  onSettle: (due: FinanceDue) => void;
}) {
  const dueMovements = movements.filter((movement) => movement.dueId === due.id);
  const remaining = Math.max(due.amount - due.paidAmount, 0);

  return <FinanceDrawer className="finance-due-drawer" label={`Detalhes de ${due.documentNumber}`} onClose={onClose}>
    <div className="finance-drawer-header"><div><span className="eyebrow">TESOURARIA · {due.direction === "A pagar" ? "OBRIGAÇÃO" : "RECEBIMENTO"}</span><h2>{due.title}</h2><p>{due.counterparty} · {due.documentNumber}</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar detalhes"><Icon name="close" size={20} /></button></div>
    <span className={`due-status finance-due-drawer-status ${due.status === "Liquidado" ? "is-settled" : due.status === "Parcialmente pago" ? "is-partial" : ""}`}>{due.status}</span>
    <div className="finance-due-drawer-grid">
      <div><span>Tipo</span><strong>{due.direction}</strong></div>
      <div><span>Documento de origem</span><strong>{due.documentNumber}</strong></div>
      <div><span>Referência interna</span><strong>{due.internalNumber ?? "—"}</strong></div>
      <div><span>Data de emissão</span><strong>{due.issueDate.split("-").reverse().join("/")}</strong></div>
      <div><span>Vencimento</span><strong>{due.dueDate.split("-").reverse().join("/")}</strong></div>
      <div><span>Valor total</span><strong>{currencyExact(due.amount)}</strong></div>
      <div><span>Liquidado</span><strong>{currencyExact(due.paidAmount)}</strong></div>
      <div className="finance-due-drawer-remaining"><span>Pendente</span><strong>{currencyExact(remaining)}</strong></div>
    </div>
    <section className="finance-due-drawer-history"><h3>Histórico de liquidações</h3>
      {dueMovements.length ? dueMovements.map((movement) => <div key={movement.id}><span>{movement.date.split("-").reverse().join("/")}</span><strong>{currencyExact(movement.amount)}</strong><span>{accounts.find((account) => account.id === movement.accountId)?.name ?? "Conta"}</span><span>{journalEntries.find((entry) => entry.id === movement.journalEntryId)?.documentNumber ?? "Sem lançamento"}</span></div>) : <p>Sem pagamentos ou recebimentos registados.</p>}
    </section>
    {due.status !== "Liquidado" && <button className="button button-primary finance-due-drawer-action" disabled={accounts.every((account) => !account.active)} onClick={() => onSettle(due)}>{due.direction === "A pagar" ? "Pagar" : "Receber"}</button>}
  </FinanceDrawer>;
}

function FinancePage({ accounts, dues, movements, journalEntries, contacts, view, onViewChange, onAddAccount, onEditAccount, onToggleAccount, onTransfer, onSettleDue, onCreateDue, onDirectMovement }: {
  accounts: FinanceAccount[];
  dues: FinanceDue[];
  movements: FinanceMovement[];
  journalEntries: JournalEntry[];
  contacts: Contact[];
  view: FinanceView;
  onViewChange: (view: FinanceView) => void;
  onAddAccount: (account: FinanceAccountDraft) => string | null;
  onEditAccount: (accountId: string, account: FinanceAccountDraft) => string | null;
  onToggleAccount: (accountId: string) => void;
  onTransfer: (sourceId: string, destinationId: string, amount: number, description: string, date: string, operationId: string) => string | null;
  onSettleDue: (dueId: string, accountId: string, amount: number, date: string, operationId: string) => string | null;
  onCreateDue: (due: FinanceDueDraft, operationId: string) => string | null;
  onDirectMovement: (accountId: string, direction: "Entrada" | "Saída", movement: { date: string; description: string; reference: string; amount: number; counterAccountCode: string }, operationId: string) => string | null;
}) {
  const [period, setPeriod] = useState("Este mês");
  const [dueFilter, setDueFilter] = useState<"Todos" | "A pagar" | "A receber">("Todos");
  const [dueSearch, setDueSearch] = useState("");
  const [dueStatusFilter, setDueStatusFilter] = useState<"Todos" | "Pendente" | "Parcialmente pago" | "Liquidado">("Todos");
  const [accountActionsId, setAccountActionsId] = useState<string | null>(null);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [accountToEdit, setAccountToEdit] = useState<FinanceAccount | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [dueDirection, setDueDirection] = useState<"A pagar" | "A receber" | null>(null);
  const [settlingDue, setSettlingDue] = useState<FinanceDue | null>(null);
  const [directMovement, setDirectMovement] = useState<{ account: FinanceAccount; direction: "Entrada" | "Saída" } | null>(null);
  const [movementsAccountId, setMovementsAccountId] = useState<string | null>(null);
  const [selectedDueId, setSelectedDueId] = useState<string | null>(null);
  const settlementOpenRef = useRef(settlingDue !== null);
  const drawersOpen = movementsAccountId !== null || selectedDueId !== null;
  const activeAccounts = accounts.filter((account) => account.active);
  const liquidBalance = accounts.reduce((total, account) => total + account.balance, 0);
  const pendingDues = dues.filter((due) => due.status !== "Liquidado");
  const receivables = pendingDues.filter((due) => due.direction === "A receber");
  const payables = pendingDues.filter((due) => due.direction === "A pagar");
  const selectedDue = dues.find((due) => due.id === selectedDueId) ?? null;

  useEffect(() => {
    settlementOpenRef.current = settlingDue !== null;
  }, [settlingDue]);

  useEffect(() => {
    if (!accountActionsId) return;
    const closeAccountActions = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest(".overview-bank-actions")) setAccountActionsId(null);
    };
    const closeAccountActionsOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountActionsId(null);
    };
    document.addEventListener("mousedown", closeAccountActions);
    document.addEventListener("keydown", closeAccountActionsOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeAccountActions);
      document.removeEventListener("keydown", closeAccountActionsOnEscape);
    };
  }, [accountActionsId]);

  useEffect(() => {
    if (!drawersOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeDrawers = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (settlementOpenRef.current) {
          setSettlingDue(null);
          return;
        }
        setMovementsAccountId(null);
        setSelectedDueId(null);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeDrawers);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeDrawers);
    };
  }, [drawersOpen]);
  const receivableTotal = receivables.reduce((total, due) => total + due.amount - due.paidAmount, 0);
  const payableTotal = payables.reduce((total, due) => total + due.amount - due.paidAmount, 0);
  const currentDate = getLocalDateString();
  const currentYear = Number(currentDate.slice(0, 4));
  const currentMonth = Number(currentDate.slice(5, 7));
  const periodMovements = movements.filter((movement) => {
    const year = Number(movement.date.slice(0, 4));
    const month = Number(movement.date.slice(5, 7));
    return period === "Todo o período"
      || (period === "Este mês" && year === currentYear && month === currentMonth)
      || (period === "Este trimestre" && year === currentYear && Math.floor((month - 1) / 3) === Math.floor((currentMonth - 1) / 3))
      || (period === "Este ano" && year === currentYear);
  });
  const flowMovements = periodMovements.filter((movement) => movement.type !== "Transferência" && movement.type !== "Saldo inicial");
  const netFlow = flowMovements.reduce((total, movement) => total + (movement.direction === "Entrada" ? movement.amount : -movement.amount), 0);
  const dueItems = dues.filter((due) => dueFilter === "Todos" || due.direction === dueFilter).sort((left, right) => left.dueDate.localeCompare(right.dueDate));
  const upcomingDues = dueItems.filter((due) => due.status !== "Liquidado").slice(0, 3);
  const formatDueDate = (date: string) => {
    const [year, month, day] = date.split("-").map(Number);
    const monthName = new Intl.DateTimeFormat("pt-AO", { month: "short" }).format(new Date(year, month - 1, 1)).replace(".", "").toUpperCase();
    return { day: String(day).padStart(2, "0"), month: monthName };
  };
  const closeAccountModal = () => {
    setAddAccountOpen(false);
    setAccountToEdit(null);
  };
  const saveAccount = (account: FinanceAccountDraft, accountId?: string) => {
    const error = accountId ? onEditAccount(accountId, account) : onAddAccount(account);
    if (error) return error;
    closeAccountModal();
    return null;
  };
  const saveDue = (due: FinanceDueDraft, operationId: string) => {
    const error = onCreateDue(due, operationId);
    if (!error) setDueDirection(null);
    return error;
  };
  const renderDueCard = (due: FinanceDue) => {
    const date = formatDueDate(due.dueDate);
    const remaining = due.amount - due.paidAmount;
    return <div className="due-item" key={due.id}>
      <div className="due-date"><strong>{date.day}</strong><span>{date.month}</span></div>
      <div className="due-copy"><button className="finance-due-link" onClick={() => setSelectedDueId(due.id)}>{due.title}</button><span>{due.counterparty} · {due.documentNumber}</span></div>
      <strong className={`due-amount ${due.direction === "A pagar" ? "expense-amount" : "income-amount"}`}>{currency(remaining)}</strong>
      <button className="due-action-button" onClick={() => setSettlingDue(due)} disabled={activeAccounts.length === 0}>{due.direction === "A pagar" ? "Pagar" : "Receber"}</button>
    </div>;
  };
  const renderDueTable = (direction: "A pagar" | "A receber") => {
    const allItems = dues.filter((due) => due.direction === direction).sort((left, right) => left.dueDate.localeCompare(right.dueDate));
    const normalizedDueSearch = normalizeSearchText(dueSearch.trim());
    const items = allItems.filter((due) => (dueStatusFilter === "Todos" || due.status === dueStatusFilter)
      && normalizeSearchText(`${due.internalNumber ?? ""} ${due.title} ${due.documentNumber} ${due.counterparty}`).includes(normalizedDueSearch));
    return <section className="panel finance-documents-panel">
      <div className="panel-heading"><div><h2>{direction === "A receber" ? "Contas a receber" : "Contas a pagar"}</h2><p>{items.length} de {allItems.length} documentos · Saldo pendente {currency(direction === "A receber" ? receivableTotal : payableTotal)}</p></div><button className="button button-primary button-small" onClick={() => setDueDirection(direction)}><Icon name="plus" size={14} /> {direction === "A receber" ? "Registar valor a receber" : "Registar obrigação"}</button></div>
      <div className="finance-documents-toolbar">
        <label className="finance-document-search"><Icon name="search" size={15} /><input type="search" placeholder="Pesquisar documento ou entidade..." value={dueSearch} onChange={(event) => setDueSearch(event.target.value)} /></label>
        <label className="finance-document-status">Estado<SearchableSelect className="finance-modern-select" value={dueStatusFilter} onChange={(value) => setDueStatusFilter(value as "Todos" | "Pendente" | "Parcialmente pago" | "Liquidado")} ariaLabel="Estado dos documentos" options={["Todos", "Pendente", "Parcialmente pago", "Liquidado"]} /></label>
        {items.length > 0 && (dueSearch || dueStatusFilter !== "Todos") && <button className="text-button" type="button" onClick={() => { setDueSearch(""); setDueStatusFilter("Todos"); }}>Limpar filtros</button>}
      </div>
      <div className="table-scroll"><table className="data-table finance-documents-table"><thead><tr><th>DOCUMENTO</th><th>{direction === "A receber" ? "CLIENTE" : "FORNECEDOR"}</th><th>EMISSÃO</th><th>VENCIMENTO</th><th className="amount-cell">VALOR</th><th className="amount-cell">LIQUIDADO</th><th className="amount-cell">PENDENTE</th><th>ESTADO</th><th>AÇÕES</th></tr></thead><tbody>{items.map((due) => {
        const remaining = Math.max(due.amount - due.paidAmount, 0);
        return <tr key={due.id}>
          <td><button className="finance-movement-link" onClick={() => setSelectedDueId(due.id)}>{due.documentNumber}</button><small className="journal-line-count">{due.title}</small><small className="finance-internal-reference">Ref. interna · {due.internalNumber ?? "—"}</small></td>
          <td>{due.counterparty}</td><td>{due.issueDate.split("-").reverse().join("/")}</td><td>{due.dueDate.split("-").reverse().join("/")}</td>
          <td className="amount-cell amount">{currencyExact(due.amount)}</td><td className="amount-cell amount">{currencyExact(due.paidAmount)}</td><td className="amount-cell amount">{currencyExact(remaining)}</td>
          <td><span className={`due-status ${due.status === "Liquidado" ? "is-settled" : due.status === "Parcialmente pago" ? "is-partial" : ""}`}>{due.status}</span></td>
          <td>{due.status === "Liquidado" ? <span className="journal-action-note">Concluído</span> : <button className="category-toggle" disabled={activeAccounts.length === 0} onClick={() => setSettlingDue(due)}>{direction === "A receber" ? "Receber" : "Pagar"}</button>}</td>
        </tr>;
      })}</tbody></table>{items.length === 0 && <div className="list-empty-state">{allItems.length === 0 ? <><span>Ainda não existem documentos nesta secção.</span><button className="text-button" type="button" onClick={() => setDueDirection(direction)}>Registar o primeiro documento</button></> : <><span>Nenhum documento corresponde aos filtros atuais.</span><button className="text-button" type="button" onClick={() => { setDueSearch(""); setDueStatusFilter("Todos"); }}>Limpar filtros</button></>}</div>}</div>
      <div className="account-footnote">Os documentos iniciais são mockados e representam saldos já reconhecidos. Novos documentos criam o lançamento de origem; liquidações parciais apenas baixam clientes/fornecedores.</div>
    </section>;
  };
  const renderAccountList = (compact = false) => <section className={`panel account-list${compact ? " account-list-compact" : ""}`}>
    <div className="panel-heading"><div><h2>Caixa e bancos</h2><p>{activeAccounts.length} contas ativas · {accounts.length} registadas</p></div><button className="text-button" onClick={() => setMovementsAccountId("all")}>Ver movimentos <span>→</span></button></div>
    {accounts.filter((account) => !compact || account.active).map((account) => <div className={`bank-row ${!account.active ? "bank-row-inactive" : ""}`} key={account.id}>
      <div className={`bank-logo ${account.tone}`}>{account.icon}</div>
      <div className="bank-description"><strong>{account.name}</strong><span>{account.detail} · PGC {account.ledgerAccountCode}</span></div>
      <div className="bank-balance"><strong>{currency(account.balance)}</strong><span>Saldo contabilístico</span></div>
      {compact ? <div className="bank-row-actions overview-bank-actions">
        <button className="category-toggle overview-bank-action" type="button" aria-label={`Registar entrada em ${account.name}`} onClick={() => { setAccountActionsId(null); setDirectMovement({ account, direction: "Entrada" }); }}><span aria-hidden="true">+</span>Entrada</button>
        <button className="category-toggle overview-bank-action" type="button" aria-label={`Registar saída de ${account.name}`} onClick={() => { setAccountActionsId(null); setDirectMovement({ account, direction: "Saída" }); }}><span aria-hidden="true">−</span>Saída</button>
        <button className="category-toggle overview-bank-action overview-bank-movements" type="button" onClick={() => { setAccountActionsId(null); setMovementsAccountId(account.id); }}><Icon name="receipt" size={13} />Movimentos</button>
        <button className="category-toggle overview-bank-more" type="button" aria-label={`Mais ações para ${account.name}`} aria-haspopup="menu" aria-expanded={accountActionsId === account.id} onClick={() => setAccountActionsId((current) => current === account.id ? null : account.id)}><Icon name="more" size={16} /></button>
        {accountActionsId === account.id && <div className="overview-bank-menu" role="menu" aria-label={`Ações para ${account.name}`}>
          <button type="button" role="menuitem" onClick={() => { setAccountActionsId(null); setAccountToEdit(account); }}>Editar conta</button>
          <button type="button" role="menuitem" onClick={() => { setAccountActionsId(null); onToggleAccount(account.id); }}>{account.active ? "Desativar conta" : "Ativar conta"}</button>
        </div>}
      </div> : <div className="bank-row-actions">
        <button className="category-toggle" onClick={() => setMovementsAccountId(account.id)}>Movimentos</button>
        {account.active && <><button className="category-toggle" onClick={() => setDirectMovement({ account, direction: "Entrada" })}>Entrada</button><button className="category-toggle" onClick={() => setDirectMovement({ account, direction: "Saída" })}>Saída</button></>}
        <button className="category-toggle" onClick={() => setAccountToEdit(account)}>Editar</button>
        <button className="category-toggle" onClick={() => onToggleAccount(account.id)}>{account.active ? "Desativar" : "Ativar"}</button>
      </div>}
    </div>)}
    {!compact && <div className="finance-accounts-total"><span>Total disponível</span><strong>{currency(liquidBalance)}</strong><small>Valores demonstrativos · saldo disponível não é resultado contabilístico.</small></div>}
  </section>;

  return <>
    <SectionTitle eyebrow="TESOURARIA" title="Financeiro" description="Resumo, contas financeiras, recebimentos e pagamentos.">
      <button className="button button-outline" onClick={() => setTransferOpen(true)} disabled={activeAccounts.length < 2}><Icon name="arrows" size={16} /> Transferir</button>
      <button className="button button-primary" onClick={() => setAddAccountOpen(true)}><Icon name="plus" size={17} /> Adicionar conta</button>
    </SectionTitle>
    <nav className="finance-tabs" aria-label="Secções da tesouraria">{([
      ["overview", "Visão geral"],
      ["accounts", "Caixa e bancos"],
      ["receivable", "A receber"],
      ["payable", "A pagar"],
    ] as const).map(([id, label]) => <button key={id} className={view === id ? "selected" : ""} onClick={() => onViewChange(id)}>{label}</button>)}</nav>
    {view === "overview" && <>
      <div className="finance-summary-toolbar"><span>Indicadores da tesouraria</span><PeriodSelect variant="compact" value={period} options={financePeriodOptions} onChange={setPeriod} ariaLabel="Período do fluxo líquido" /></div>
      <div className="finance-overview finance-overview-four">
        <div className="finance-total"><span>Saldo em caixa e bancos</span><strong>{currency(liquidBalance)}</strong><small>{activeAccounts.length} contas financeiras ativas · posição atual</small></div>
        <div className="finance-total secondary-total"><span>Contas a receber</span><strong>{currency(receivableTotal)}</strong><small>{receivables.length} documentos em aberto</small></div>
        <div className="finance-total secondary-total"><span>Contas a pagar</span><strong>{currency(payableTotal)}</strong><small>{payables.length} documentos em aberto</small></div>
        <div className="finance-total secondary-total"><span>Fluxo líquido · {period.toLowerCase()}</span><strong className={netFlow >= 0 ? "income-amount" : "expense-amount"}>{netFlow >= 0 ? "+" : "−"} {currency(Math.abs(netFlow))}</strong><small>Entradas e saídas · transferências internas excluídas</small></div>
      </div>
      <div className="finance-accounting-note">O saldo disponível é dinheiro nas contas; não é o resultado contabilístico. O fluxo líquido considera os movimentos do período selecionado.</div>
      <div className="finance-content-grid finance-content-grid-overview">{renderAccountList(true)}
        <section className="panel due-panel due-panel-overview"><div className="panel-heading"><div><h2>Próximos vencimentos</h2><p>{pendingDues.length} documentos pendentes</p></div><div className="due-filter"><SearchableSelect className="finance-modern-select finance-due-select" value={dueFilter} onChange={(value) => setDueFilter(value as "Todos" | "A pagar" | "A receber")} ariaLabel="Filtrar vencimentos" options={["Todos", "A pagar", "A receber"]} /></div></div>
          {upcomingDues.map(renderDueCard)}
          {upcomingDues.length === 0 ? <div className="due-empty-state">
            <span className="due-empty-icon"><Icon name="calendar" size={25} /></span>
            <strong>Sem vencimentos pendentes</strong>
            <p>Não existem faturas ou pagamentos com vencimento para este período.</p>
            <div className="due-empty-actions">
              <button type="button" className="button button-outline" onClick={() => onViewChange("receivable")}>Ver contas a receber <span>→</span></button>
              <button type="button" className="button button-outline" onClick={() => onViewChange("payable")}>Ver contas a pagar <span>→</span></button>
            </div>
          </div> : <div className="finance-due-shortcuts"><button className="text-button" onClick={() => onViewChange("receivable")}>Ver contas a receber →</button><button className="text-button" onClick={() => onViewChange("payable")}>Ver contas a pagar →</button></div>}
        </section>
      </div>
    </>}
    {view === "accounts" && <>{renderAccountList()}<div className="finance-accounting-note">Saldos e movimentos são demonstrativos. Cada movimento novo gera lançamento equilibrado no PGC associado à conta.</div></>}
    {view === "receivable" && renderDueTable("A receber")}
    {view === "payable" && renderDueTable("A pagar")}
    {addAccountOpen && <FinanceAccountModal account={null} onClose={closeAccountModal} onSave={(account) => saveAccount(account)} />}
    {accountToEdit && <FinanceAccountModal account={accountToEdit} onClose={closeAccountModal} onSave={(account) => saveAccount(account, accountToEdit.id)} />}
    {transferOpen && <FinanceTransferModal accounts={activeAccounts} onClose={() => setTransferOpen(false)} onTransfer={onTransfer} />}
    {dueDirection && <FinanceDueModal direction={dueDirection} contacts={contacts} onClose={() => setDueDirection(null)} onSave={saveDue} />}
    {settlingDue && <FinanceSettlementModal due={settlingDue} accounts={accounts} onClose={() => setSettlingDue(null)} onSettle={onSettleDue} />}
    {directMovement && <FinanceDirectMovementModal account={directMovement.account} direction={directMovement.direction} onClose={() => setDirectMovement(null)} onSave={(movement, operationId) => { const error = onDirectMovement(directMovement.account.id, directMovement.direction, movement, operationId); if (!error) setDirectMovement(null); return error; }} />}
    {movementsAccountId !== null && <FinanceMovementsDrawer accounts={accounts} movements={movements} journalEntries={journalEntries} initialAccountId={movementsAccountId === "all" ? null : movementsAccountId} onClose={() => setMovementsAccountId(null)} />}
    {selectedDue && <FinanceDueDrawer due={selectedDue} accounts={accounts} movements={movements} journalEntries={journalEntries} onClose={() => setSelectedDueId(null)} onSettle={setSettlingDue} />}
  </>;
}

type ContactListItem = Contact & { registered: boolean };

function ContactModal({ contact, contacts, onClose, onOpenExisting, onSave }: {
  contact: ContactListItem | null;
  contacts: Contact[];
  onClose: () => void;
  onOpenExisting: (contact: Contact) => void;
  onSave: (draft: ContactDraft, contactId?: string, originalName?: string) => string | null;
}) {
  useEscapeKey(onClose);
  const journalAccounts = useContext(LedgerAccountsContext);
  const [name, setName] = useState(contact?.name ?? "");
  const [kind, setKind] = useState<ContactKind>(contact?.kind ?? "Cliente");
  const [entityType, setEntityType] = useState<ContactEntityType>(contact?.entityType ?? "Empresa");
  const [nif, setNif] = useState(contact?.nif ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [contactPerson, setContactPerson] = useState(contact?.contactPerson ?? "");
  const [address, setAddress] = useState(contact?.address ?? "");
  const [city, setCity] = useState(contact?.city ?? "");
  const [province, setProvince] = useState(contact?.province ?? "");
  const [country, setCountry] = useState(contact?.country ?? "Angola");
  const [paymentTerms, setPaymentTerms] = useState(contact?.paymentTerms ?? "Pronto pagamento");
  const [creditLimit, setCreditLimit] = useState(contact?.creditLimit ? String(contact.creditLimit) : "");
  const [notes, setNotes] = useState(contact?.notes ?? "");
  const [customerAccountCode, setCustomerAccountCode] = useState(contact?.customerAccountCode ?? getThirdPartyAccountOptions("Cliente", journalAccounts)[0]?.code ?? "");
  const [supplierAccountCode, setSupplierAccountCode] = useState(contact?.supplierAccountCode ?? getThirdPartyAccountOptions("Fornecedor", journalAccounts)[0]?.code ?? "");
  const [nifChangeConfirmed, setNifChangeConfirmed] = useState(false);
  const [error, setError] = useState("");
  const isRegisteringExisting = contact && !contact.registered;
  const title = !contact ? "Novo contacto" : isRegisteringExisting ? "Registar contacto" : "Editar contacto";
  const registeredContactId = contact?.registered ? contact.id : undefined;
  const duplicateNifContact = normalizeNif(nif)
    ? contacts.find((candidate) => candidate.id !== registeredContactId && normalizeNif(candidate.nif) === normalizeNif(nif))
    : undefined;
  const nifChanged = Boolean(contact?.registered && normalizeNif(contact.nif) !== normalizeNif(nif));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (nifChanged && !nifChangeConfirmed) {
      setError("Confirme a alteração do NIF para continuar.");
      return;
    }
    const parsedCreditLimit = creditLimit.trim() ? parseAmountInput(creditLimit) : null;
    if (creditLimit.trim() && (parsedCreditLimit === null || parsedCreditLimit < 0)) {
      setError("Indique um limite de crédito válido ou deixe o campo vazio.");
      return;
    }
    const result = onSave({
      name: name.trim(),
      kind,
      entityType,
      nif: nif.trim(),
      email: email.trim(),
      phone: phone.trim(),
      contactPerson: contactPerson.trim(),
      address: address.trim(),
      city: city.trim(),
      province: province.trim(),
      country: country.trim(),
      paymentTerms,
      creditLimit: kind === "Fornecedor" ? null : parsedCreditLimit,
      notes: notes.trim(),
      customerAccountCode: kind === "Fornecedor" ? "" : customerAccountCode,
      supplierAccountCode: kind === "Cliente" ? "" : supplierAccountCode,
    }, contact?.id, contact?.name);
    if (result) setError(result);
    else onClose();
  };

  return typeof document === "undefined" ? null : createPortal(<div className="modal-backdrop finance-modal-backdrop dashboard-aurora" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal finance-modal contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title">
      <div className="modal-header"><div><span className="eyebrow">GESTÃO · CONTACTOS</span><h2 id="contact-modal-title">{title}</h2><p className="contact-modal-subtitle">Organize os dados fiscais, contactos e condições comerciais desta entidade.</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
      <form onSubmit={submit}>
        <div className="contact-modal-content">
          <section className="contact-form-section">
            <div className="contact-form-section-heading"><h3>Identificação</h3><p>Dados principais e classificação da entidade.</p></div>
            <div className="contact-form-grid">
              <fieldset className="contact-fieldset contact-kind-field"><legend>Tipo de contacto</legend><div className="contact-kind-options">{(["Cliente", "Fornecedor", "Ambos"] as const).map((option) => <label key={option}><input type="radio" name="contact-kind" value={option} checked={kind === option} onChange={() => { setKind(option); setError(""); }} /><span>{option}</span></label>)}</div></fieldset>
              <fieldset className="contact-fieldset contact-entity-field"><legend>Tipo de entidade</legend><div className="contact-kind-options">{(["Empresa", "Particular"] as const).map((option) => <label key={option}><input type="radio" name="contact-entity" value={option} checked={entityType === option} onChange={() => setEntityType(option)} /><span>{option}</span></label>)}</div></fieldset>
              <label className="form-label contact-name-field">{entityType === "Empresa" ? "Nome da empresa *" : "Nome completo *"}<input autoFocus required value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder={entityType === "Empresa" ? "Nome ou razão social" : "Nome do cliente"} /></label>
              <label className="form-label">NIF *<input required value={nif} onChange={(event) => { setNif(event.target.value); setError(""); setNifChangeConfirmed(false); }} placeholder="Número de identificação fiscal" /></label>
              {duplicateNifContact && <div className="contact-nif-match" role="status">Este NIF já está associado a <strong>{duplicateNifContact.name}</strong>.<button type="button" onClick={() => onOpenExisting(duplicateNifContact)}>Abrir contacto existente</button></div>}
              {nifChanged && <label className="contact-nif-confirm"><input type="checkbox" checked={nifChangeConfirmed} onChange={(event) => { setNifChangeConfirmed(event.target.checked); setError(""); }} /><span>Confirmo a alteração do NIF de {contact?.nif} para {nif}.</span></label>}
            </div>
          </section>
          <section className="contact-form-section">
            <div className="contact-form-section-heading"><h3>Contacto e localização</h3><p>Como contactar esta entidade e onde está localizada.</p></div>
            <div className="contact-form-grid">
              <label className="form-label">Telefone<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+244 9xx xxx xxx" /></label>
              <label className="form-label">E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nome@empresa.ao" /></label>
              <label className="form-label contact-address-field">Endereço<input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Rua, bairro ou município" /></label>
              <label className="form-label">Município<input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Ex.: Luanda" /></label>
              <label className="form-label">Província<input value={province} onChange={(event) => setProvince(event.target.value)} placeholder="Ex.: Luanda" /></label>
              <label className="form-label">País<input value={country} onChange={(event) => setCountry(event.target.value)} /></label>
              <label className="form-label contact-person-field">Pessoa de contacto<input value={contactPerson} onChange={(event) => setContactPerson(event.target.value)} placeholder="Nome do responsável" /></label>
            </div>
          </section>
          <section className="contact-form-section">
            <div className="contact-form-section-heading"><h3>Condições comerciais</h3><p>Defina as condições de pagamento e as contas de registo.</p></div>
            <div className="contact-form-grid">
              <label className="form-label">Condições de pagamento *<SearchableSelect className="contact-payment-select" value={paymentTerms} onChange={setPaymentTerms} ariaLabel="Condições de pagamento" portalMenu options={["Pronto pagamento", "15 dias", "30 dias", "45 dias", "60 dias"]} /></label>
              {kind !== "Fornecedor" && <label className="form-label">Limite de crédito (Kz)<input inputMode="decimal" value={creditLimit} onChange={(event) => { setCreditLimit(event.target.value); setError(""); }} placeholder="Sem limite definido" /></label>}
              {kind !== "Fornecedor" && <label className="form-label contact-account-field">Conta contabilística · Cliente *<SearchableSelect value={customerAccountCode} onChange={setCustomerAccountCode} ariaLabel="Conta contabilística de cliente" placeholder="Selecionar conta analítica ativa" portalMenu options={[{ value: "", label: "Selecionar conta analítica ativa" }, ...getThirdPartyAccountOptions("Cliente", journalAccounts).map((account) => ({ value: account.code, label: `${account.code} · ${account.name}` }))]} /></label>}
              {kind !== "Cliente" && <label className="form-label contact-account-field">Conta contabilística · Fornecedor *<SearchableSelect value={supplierAccountCode} onChange={setSupplierAccountCode} ariaLabel="Conta contabilística de fornecedor" placeholder="Selecionar conta analítica ativa" portalMenu options={[{ value: "", label: "Selecionar conta analítica ativa" }, ...getThirdPartyAccountOptions("Fornecedor", journalAccounts).map((account) => ({ value: account.code, label: `${account.code} · ${account.name}` }))]} /></label>}
              <label className="form-label contact-notes-field">Observações<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} placeholder="Notas internas opcionais" /></label>
            </div>
            <p className="finance-modal-note">A conta de terceiro deve ser uma conta da classe 3, ativa e autorizada para lançamentos diretos no PGC desta empresa.</p>
          </section>
          {error && <div className="form-error" role="alert">{error}</div>}
        </div>
        <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> Guardar contacto</button></div>
      </form>
    </div>
  </div>, document.body);
}

function ContactProfile({ contact, contacts, dues, movements, journalEntries, tab, onTabChange, onEdit, onToggleContact, onCreateDue }: {
  contact: ContactListItem;
  contacts: Contact[];
  dues: FinanceDue[];
  movements: FinanceMovement[];
  journalEntries: JournalEntry[];
  tab: ContactProfileTab;
  onTabChange: (tab: ContactProfileTab) => void;
  onEdit: () => void;
  onToggleContact: (contactId: string) => void;
  onCreateDue: (due: FinanceDueDraft, operationId: string) => string | null;
}) {
  const journalAccounts = useContext(LedgerAccountsContext);
  const [dueModal, setDueModal] = useState<"A receber" | "A pagar" | null>(null);
  const nifHistory = contact.nifHistory ?? [];
  const selectedDues = dues.filter((due) => due.counterpartyId
    ? due.counterpartyId === contact.id
    : normalizeContactName(due.counterparty) === normalizeContactName(contact.name)).sort((left, right) => right.issueDate.localeCompare(left.issueDate));
  const documentNumbers = new Set(selectedDues.map((due) => due.documentNumber));
  const documentIds = new Set(selectedDues.map((due) => due.id));
  const relatedMovements = movements.filter((movement) => (movement.dueId && documentIds.has(movement.dueId))
    || selectedDues.some((due) => movement.reference && movement.reference === due.documentNumber));
  const postedEntries = journalEntries.filter((entry): entry is PostedJournalEntry => entry.status === "Contabilizado"
    && (documentNumbers.has(entry.sourceDocument)
      || entry.lines.some((line) => line.counterparty && normalizeContactName(line.counterparty) === normalizeContactName(contact.name))));
  const isCustomer = contact.kind === "Cliente" || contact.kind === "Ambos";
  const isSupplier = contact.kind === "Fornecedor" || contact.kind === "Ambos";
  const customerDues = selectedDues.filter((due) => due.direction === "A receber");
  const supplierDues = selectedDues.filter((due) => due.direction === "A pagar");
  const receivable = customerDues.reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
  const payable = supplierDues.reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
  const totalReceived = customerDues.reduce((total, due) => total + due.paidAmount, 0);
  const totalPaid = supplierDues.reduce((total, due) => total + due.paidAmount, 0);
  const totalDocumented = selectedDues.reduce((total, due) => total + due.amount, 0);
  const availableAccounts = [
    ...(isCustomer ? [{ kind: "Cliente" as const, code: contact.customerAccountCode }] : []),
    ...(isSupplier ? [{ kind: "Fornecedor" as const, code: contact.supplierAccountCode }] : []),
  ].map((mapping) => ({ ...mapping, account: journalAccounts.find((account) => account.code === mapping.code) }));
  const accountSummaries = availableAccounts.map(({ kind, code, account }) => {
    const lines = postedEntries.flatMap((entry) => entry.lines.filter((line) => line.accountCode === code
      && (documentNumbers.has(entry.sourceDocument) || normalizeContactName(line.counterparty || "") === normalizeContactName(contact.name))));
    const debit = lines.reduce((total, line) => total + line.debit, 0);
    const credit = lines.reduce((total, line) => total + line.credit, 0);
    return { kind, code, account, debit, credit, balance: kind === "Cliente" ? debit - credit : credit - debit };
  });
  const dueSave = (draft: FinanceDueDraft, operationId: string) => {
    const error = onCreateDue(draft, operationId);
    if (!error) setDueModal(null);
    return error;
  };
  const historyRows = [
    ...relatedMovements.map((movement) => ({
      id: movement.id,
      date: movement.date,
      description: movement.description,
      reference: movement.reference || "—",
      kind: movement.type,
      debit: movement.direction === "Saída" ? movement.amount : 0,
      credit: movement.direction === "Entrada" ? movement.amount : 0,
    })),
    ...postedEntries.map((entry) => ({
      id: entry.id,
      date: entry.date,
      description: entry.description,
      reference: entry.documentNumber,
      kind: "Lançamento contabilístico",
      debit: entry.lines.filter((line) => line.counterparty && normalizeContactName(line.counterparty) === normalizeContactName(contact.name)).reduce((total, line) => total + line.debit, 0),
      credit: entry.lines.filter((line) => line.counterparty && normalizeContactName(line.counterparty) === normalizeContactName(contact.name)).reduce((total, line) => total + line.credit, 0),
    })),
    ...selectedDues.map((due) => ({
      id: `document-${due.id}`,
      date: due.issueDate,
      description: `${due.direction} · ${due.title}`,
      reference: due.documentNumber,
      kind: "Documento",
      debit: due.direction === "A pagar" ? due.amount : 0,
      credit: due.direction === "A receber" ? due.amount : 0,
    })),
  ].sort((left, right) => right.date.localeCompare(left.date));
  const openDue = (direction: "A receber" | "A pagar") => {
    if (!contact.active || !contact.registered) return;
    setDueModal(direction);
  };

  return <section className="contact-profile">
    <div className="contact-profile-heading">
      <div className="contact-profile-identity">
        <span className="contact-avatar contact-profile-avatar">{contact.name.slice(0, 1).toUpperCase()}</span>
        <div><span className="eyebrow">PERFIL DA ENTIDADE</span><h2>{contact.name}</h2><p>{contact.kind.toLocaleUpperCase("pt-AO")} · NIF {contact.nif || "por informar"} · {contact.entityType}</p></div>
        <span className={`contact-status-pill ${contact.active ? "contact-status-active" : "contact-status-inactive"}`}>{contact.active ? "Ativo" : "Inativo"}</span>
      </div>
      <div className="contact-profile-actions">
        <button className="button button-outline button-small" type="button" onClick={onEdit}>{contact.registered ? "Editar dados" : "Registar contacto"}</button>
        {contact.registered && <button className="button button-outline button-small" type="button" onClick={() => onToggleContact(contact.id)}>{contact.active ? "Desativar" : "Reativar"}</button>}
      </div>
    </div>
    <div className="contact-profile-kpis">
      {isCustomer && <><div><span>Total a receber</span><strong className="income-amount">{currency(receivable)}</strong></div><div><span>Total recebido</span><strong>{currency(totalReceived)}</strong></div></>}
      {isSupplier && <><div><span>Total a pagar</span><strong className="expense-amount">{currency(payable)}</strong></div><div><span>Total pago</span><strong>{currency(totalPaid)}</strong></div></>}
      <div><span>Total documentado</span><strong>{currency(totalDocumented)}</strong></div>
    </div>
    <nav className="contact-profile-tabs" aria-label="Separadores do perfil">{(["Resumo", "Documentos", "Movimentos", "Dados", "Contabilidade"] as const).map((item) => <button type="button" key={item} className={tab === item ? "active" : ""} aria-current={tab === item ? "page" : undefined} onClick={() => onTabChange(item)}>{item}</button>)}</nav>
    {tab === "Resumo" && <div className="contact-profile-summary">
      <section className="panel contact-profile-card"><div className="contact-profile-section-heading"><div><h3>Resumo financeiro</h3><p>Saldos em aberto calculados a partir dos documentos associados.</p></div></div><div className="contact-profile-balance-grid">{isCustomer && <div><span>Saldo a receber</span><strong className="income-amount">{currency(receivable)}</strong></div>}{isSupplier && <div><span>Saldo a pagar</span><strong className="expense-amount">{currency(payable)}</strong></div>}<div><span>Documentos registados</span><strong>{selectedDues.length}</strong></div><div><span>Condições de pagamento</span><strong>{contact.paymentTerms || "Não definidas"}</strong></div></div></section>
      <section className="panel contact-profile-card"><div className="contact-profile-section-heading"><div><h3>Dados de contacto</h3><p>Informações principais da entidade.</p></div><button className="category-toggle" type="button" onClick={onEdit}>Editar</button></div><div className="contact-profile-data-grid"><span>Telefone<strong>{contact.phone || "Não informado"}</strong></span><span>E-mail<strong>{contact.email || "Não informado"}</strong></span><span>Endereço<strong>{contact.address || "Não informado"}</strong></span><span>Província<strong>{contact.province || contact.city || "Não informada"}</strong></span></div></section>
      <section className="panel contact-profile-card contact-profile-recent"><div className="contact-profile-section-heading"><div><h3>Últimos documentos</h3><p>Documentos financeiros mais recentes.</p></div><button className="category-toggle" type="button" onClick={() => onTabChange("Documentos")}>Ver documentos</button></div><ContactDueTable dues={selectedDues.slice(0, 4)} /></section>
    </div>}
    {tab === "Documentos" && <section className="panel contact-profile-card contact-profile-full"><div className="contact-profile-section-heading"><div><h3>Documentos</h3><p>Faturas e obrigações registadas para esta entidade.</p></div><div className="contact-profile-actions">{isCustomer && <button className="button button-outline button-small" type="button" disabled={!contact.active} onClick={() => openDue("A receber")}>Registar a receber</button>}{isSupplier && <button className="button button-outline button-small" type="button" disabled={!contact.active} onClick={() => openDue("A pagar")}>Registar a pagar</button>}</div></div><ContactDueTable dues={selectedDues} /></section>}
    {tab === "Movimentos" && <section className="panel contact-profile-card contact-profile-full"><div className="contact-profile-section-heading"><div><h3>Movimentos</h3><p>Documentos, liquidações e lançamentos associados, por data.</p></div></div><div className="table-scroll contact-profile-table-scroll"><table className="data-table contact-history-table"><thead><tr><th>DATA</th><th>DESCRIÇÃO</th><th>TIPO</th><th>REFERÊNCIA</th><th>DÉBITO</th><th>CRÉDITO</th></tr></thead><tbody>{historyRows.map((row) => <tr key={row.id}><td>{row.date.split("-").reverse().join("/")}</td><td>{row.description}</td><td>{row.kind}</td><td>{row.reference}</td><td>{row.debit ? currency(row.debit) : "—"}</td><td>{row.credit ? currency(row.credit) : "—"}</td></tr>)}</tbody></table>{historyRows.length === 0 && <div className="empty-report">Ainda não existem movimentos associados a esta entidade.</div>}</div></section>}
    {tab === "Dados" && <section className="panel contact-profile-card contact-profile-full"><div className="contact-profile-section-heading"><div><h3>Dados cadastrais</h3><p>Informações fiscais, comerciais e de contacto.</p></div><button className="button button-outline button-small" type="button" onClick={onEdit}>Editar dados</button></div><div className="contact-profile-data-grid contact-profile-data-grid-full"><span>Tipo de contacto<strong>{contact.kind}</strong></span><span>Tipo de entidade<strong>{contact.entityType}</strong></span><span>NIF<strong>{contact.nif}</strong></span><span>Telefone<strong>{contact.phone || "Não informado"}</strong></span><span>E-mail<strong>{contact.email || "Não informado"}</strong></span><span>Endereço<strong>{contact.address || "Não informado"}</strong></span><span>Província<strong>{contact.province || contact.city || "Não informada"}</strong></span><span>País<strong>{contact.country || "Não informado"}</strong></span><span>Condições de pagamento<strong>{contact.paymentTerms}</strong></span><span>Limite de crédito<strong>{contact.creditLimit ? currency(contact.creditLimit) : "Sem limite definido"}</strong></span><span>Estado<strong>{contact.active ? "Ativo" : "Inativo"}</strong></span><span>Observações<strong>{contact.notes || "Sem observações"}</strong></span><span>Criado em<strong>{contact.createdAt.split("-").reverse().join("/")}</strong></span>{nifHistory.length > 0 && <span>Histórico de NIF<strong>{nifHistory.join(" · ")}</strong></span>}</div></section>}
    {tab === "Contabilidade" && <div className="contact-accounting-layout"><section className="panel contact-profile-card"><div className="contact-profile-section-heading"><div><h3>Contas de terceiro</h3><p>Associações às contas da classe 3 do PGC ativo.</p></div></div>{accountSummaries.map((summary) => <div className="contact-ledger-account" key={summary.kind}><span className="contact-ledger-icon"><Icon name="book" size={16} /></span><div><small>{summary.kind}</small><strong>{summary.account ? `${summary.account.code} · ${summary.account.name}` : "Conta não configurada"}</strong><span>{summary.account?.active && summary.account.postingAllowed ? "Ativa · permite lançamentos" : "Conta inválida ou inativa"}</span></div></div>)}</section>
      <section className="panel contact-profile-card"><div className="contact-profile-section-heading"><div><h3>Saldo contabilístico</h3><p>Derivado dos lançamentos contabilizados associados a esta entidade.</p></div></div>{accountSummaries.map((summary) => <div className="contact-ledger-balance" key={summary.kind}><div><span>{summary.kind} · {summary.code}</span><strong>{summary.balance >= 0 ? "Saldo devedor" : "Saldo credor"}</strong></div><b>{currency(Math.abs(summary.balance))}</b><small>Débitos {currency(summary.debit)} · Créditos {currency(summary.credit)}</small></div>)}{postedEntries.length === 0 && <p className="contact-ledger-note">Os documentos iniciais são dados demonstrativos e ainda não têm lançamentos individuais associados.</p>}</section>
      <section className="panel contact-profile-card contact-profile-full"><div className="contact-profile-section-heading"><div><h3>Razão da entidade</h3><p>Lançamentos contabilizados associados ao contacto e às respetivas contas.</p></div></div><div className="table-scroll contact-profile-table-scroll"><table className="data-table contact-history-table"><thead><tr><th>DATA</th><th>DOCUMENTO</th><th>DIÁRIO</th><th>DESCRIÇÃO</th><th>DÉBITO</th><th>CRÉDITO</th></tr></thead><tbody>{postedEntries.map((entry) => {const lines = entry.lines.filter((line) => line.counterparty && normalizeContactName(line.counterparty) === normalizeContactName(contact.name) || documentNumbers.has(entry.sourceDocument) && availableAccounts.some((mapping) => mapping.code === line.accountCode));return <tr key={entry.id}><td>{entry.date.split("-").reverse().join("/")}</td><td>{entry.documentNumber}</td><td>{entry.journalCode}</td><td>{entry.description}</td><td>{currency(lines.reduce((total, line) => total + line.debit, 0))}</td><td>{currency(lines.reduce((total, line) => total + line.credit, 0))}</td></tr>;})}</tbody></table>{postedEntries.length === 0 && <div className="empty-report">Ainda não existem lançamentos contabilísticos individuais para esta entidade.</div>}</div></section></div>}
    {dueModal && <FinanceDueModal direction={dueModal} contacts={contacts} initialCounterparty={contact.name} onClose={() => setDueModal(null)} onSave={dueSave} />}
  </section>;
}

function ContactDueTable({ dues }: { dues: FinanceDue[] }) {
  return <div className="table-scroll contact-profile-table-scroll">{dues.length > 0 ? <table className="data-table contact-history-table"><thead><tr><th>DOCUMENTO</th><th>DESCRIÇÃO</th><th>EMISSÃO</th><th>VENCIMENTO</th><th>VALOR</th><th>PENDENTE</th><th>ESTADO</th></tr></thead><tbody>{dues.map((due) => <tr key={due.id}><td>{due.documentNumber}<small className="finance-internal-reference">Ref. interna · {due.internalNumber ?? "—"}</small></td><td>{due.title}</td><td>{due.issueDate.split("-").reverse().join("/")}</td><td>{due.dueDate.split("-").reverse().join("/")}</td><td>{currency(due.amount)}</td><td>{currency(Math.max(due.amount - due.paidAmount, 0))}</td><td><span className={`due-status ${due.status === "Liquidado" ? "is-settled" : due.status === "Parcialmente pago" ? "is-partial" : ""}`}>{due.status}</span></td></tr>)}</tbody></table> : <div className="empty-report">Ainda não existem documentos associados a esta entidade.</div>}</div>;
}

function ContactsPage({ contacts, dues, movements, journalEntries, selectedIdentifier, selectedTab, onNavigateContact, onCloseContact, onSaveContact, onToggleContact, onCreateDue }: {
  contacts: Contact[];
  dues: FinanceDue[];
  movements: FinanceMovement[];
  journalEntries: JournalEntry[];
  selectedIdentifier: { kind: "id" | "name"; value: string } | null;
  selectedTab: ContactProfileTab;
  onNavigateContact: (identifier: { kind: "id" | "name"; value: string }, tab: ContactProfileTab) => void;
  onCloseContact: () => void;
  onSaveContact: (draft: ContactDraft, contactId?: string, originalName?: string) => string | null;
  onToggleContact: (contactId: string) => void;
  onCreateDue: (due: FinanceDueDraft, operationId: string) => string | null;
}) {
  const [kindFilter, setKindFilter] = useState<"Todos" | "Cliente" | "Fornecedor" | "Ambos">("Todos");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [entityTypeFilter, setEntityTypeFilter] = useState<"Todos" | ContactEntityType>("Todos");
  const [search, setSearch] = useState("");
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);
  const [hasDocumentsFilter, setHasDocumentsFilter] = useState(false);
  const [hasOpenBalanceFilter, setHasOpenBalanceFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [openContactActionsId, setOpenContactActionsId] = useState<string | null>(null);
  const [contactActionsPosition, setContactActionsPosition] = useState<{ top: number; left: number } | null>(null);
  const [contactModal, setContactModal] = useState<ContactListItem | null | undefined>(undefined);
  const advancedFiltersRef = useRef<HTMLDivElement>(null);
  const contactActionsRef = useRef<HTMLDivElement>(null);
  const contactActionsMenuRef = useRef<HTMLDivElement>(null);

  const unregisteredMap = new Map<string, { name: string; kind: ContactKind; createdAt: string }>();
  dues.forEach((due) => {
    const linked = due.counterpartyId
      ? contacts.some((contact) => contact.id === due.counterpartyId)
      : contacts.some((contact) => normalizeContactName(contact.name) === normalizeContactName(due.counterparty));
    if (linked) return;
    const key = normalizeContactName(due.counterparty);
    const current = unregisteredMap.get(key);
    const kind = due.direction === "A receber" ? "Cliente" : "Fornecedor";
    unregisteredMap.set(key, {
      name: due.counterparty,
      kind: current && current.kind !== kind ? "Ambos" : current?.kind || kind,
      createdAt: current && current.createdAt < due.issueDate ? current.createdAt : due.issueDate,
    });
  });
  const contactItems: ContactListItem[] = [
    ...contacts.map((contact) => ({ ...contact, registered: true })),
    ...Array.from(unregisteredMap.entries()).map(([key, contact]) => ({
      id: `unregistered:${key}`,
      name: contact.name,
      kind: contact.kind,
      nif: "",
      email: "",
      phone: "",
      contactPerson: "",
      address: "",
      city: "",
      entityType: "Empresa" as const,
      province: "",
      country: "Angola",
      paymentTerms: "Pronto pagamento",
      creditLimit: null,
      notes: "",
      customerAccountCode: "",
      supplierAccountCode: "",
      nifHistory: [],
      active: true,
      createdAt: contact.createdAt,
      registered: false,
    })),
  ];
  const openReceivables = dues.filter((due) => due.direction === "A receber" && due.status !== "Liquidado").reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
  const openPayables = dues.filter((due) => due.direction === "A pagar" && due.status !== "Liquidado").reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
  const registeredClients = contacts.filter((contact) => contact.kind === "Cliente" || contact.kind === "Ambos").length;
  const activeClients = contacts.filter((contact) => contact.active && (contact.kind === "Cliente" || contact.kind === "Ambos")).length;
  const registeredSuppliers = contacts.filter((contact) => contact.kind === "Fornecedor" || contact.kind === "Ambos").length;
  const activeSuppliers = contacts.filter((contact) => contact.active && (contact.kind === "Fornecedor" || contact.kind === "Ambos")).length;
  const contactRows = contactItems.map((contact) => {
    const documents = dues.filter((due) => due.counterpartyId ? due.counterpartyId === contact.id : normalizeContactName(due.counterparty) === normalizeContactName(contact.name));
    const receivable = documents.filter((due) => due.direction === "A receber").reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
    const payable = documents.filter((due) => due.direction === "A pagar").reduce((total, due) => total + Math.max(due.amount - due.paidAmount, 0), 0);
    return { contact, documents, receivable, payable };
  });
  const contactTabCounts = {
    Todos: contactItems.length,
    Cliente: contactItems.filter((contact) => contact.kind === "Cliente").length,
    Fornecedor: contactItems.filter((contact) => contact.kind === "Fornecedor").length,
    Ambos: contactItems.filter((contact) => contact.kind === "Ambos").length,
  };
  const filteredContacts = contactRows.filter(({ contact, documents, receivable, payable }) => {
    const matchesKind = kindFilter === "Todos"
      || contact.kind === kindFilter;
    const matchesStatus = statusFilter === "Todos"
      || (statusFilter === "Ativos" && contact.registered && contact.active)
      || (statusFilter === "Inativos" && contact.registered && !contact.active)
      || (statusFilter === "Por registar" && !contact.registered);
    const matchesEntityType = entityTypeFilter === "Todos" || contact.entityType === entityTypeFilter;
    const searchText = normalizeSearchText(`${contact.name} ${contact.nif} ${contact.email} ${contact.phone} ${contact.contactPerson} ${contact.city} ${contact.province}`);
    const matchesDocuments = !hasDocumentsFilter || documents.length > 0;
    const matchesOpenBalance = !hasOpenBalanceFilter || receivable + payable > 0;
    return matchesKind && matchesStatus && matchesEntityType && matchesDocuments && matchesOpenBalance && searchText.includes(normalizeSearchText(search.trim()));
  }).sort((left, right) => left.contact.name.localeCompare(right.contact.name, "pt-AO"));
  const pageCount = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const displayedPage = Math.min(currentPage, pageCount);
  const pageStart = filteredContacts.length === 0 ? 0 : (displayedPage - 1) * pageSize + 1;
  const pageEnd = Math.min(displayedPage * pageSize, filteredContacts.length);
  const pageContacts = filteredContacts.slice((displayedPage - 1) * pageSize, displayedPage * pageSize);
  const visiblePageNumbers = Array.from(new Set([1, displayedPage - 1, displayedPage, displayedPage + 1, pageCount]))
    .filter((page) => page >= 1 && page <= pageCount)
    .sort((left, right) => left - right);
  const paginationItems = visiblePageNumbers.flatMap((page, index) => {
    const previousPage = visiblePageNumbers[index - 1];
    return index > 0 && page - previousPage > 1 ? [`ellipsis-${previousPage}`, page] : [page];
  });
  const activeAdvancedFiltersCount = Number(hasDocumentsFilter) + Number(hasOpenBalanceFilter);
  const openActionsContact = pageContacts.find(({ contact }) => contact.id === openContactActionsId)?.contact ?? null;

  useEffect(() => {
    if (!advancedFiltersOpen && !openContactActionsId) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (advancedFiltersOpen && !advancedFiltersRef.current?.contains(target)) setAdvancedFiltersOpen(false);
      if (openContactActionsId && !contactActionsRef.current?.contains(target) && !contactActionsMenuRef.current?.contains(target)) setOpenContactActionsId(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAdvancedFiltersOpen(false);
        setOpenContactActionsId(null);
      }
    };
    const closeContactActions = () => setOpenContactActionsId(null);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeContactActions);
    document.addEventListener("scroll", closeContactActions, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeContactActions);
      document.removeEventListener("scroll", closeContactActions, true);
    };
  }, [advancedFiltersOpen, openContactActionsId]);
  const selectedContact = selectedIdentifier
    ? contactItems.find((contact) => selectedIdentifier.kind === "id"
      ? contact.id === selectedIdentifier.value
      : contact.name === selectedIdentifier.value) ?? null
    : null;
  const saveContact = (draft: ContactDraft, contactId?: string, originalName?: string) => {
    const error = onSaveContact(draft, contactId, originalName);
    if (!error) {
      onNavigateContact({ kind: "name", value: draft.name.trim() }, "Resumo");
      setContactModal(undefined);
    }
    return error;
  };
  const openExistingContact = (contact: Contact) => {
    onNavigateContact({ kind: "id", value: contact.id }, "Resumo");
    setContactModal(undefined);
  };

  const hasSelectedContact = Boolean(selectedIdentifier);
  const changeContactTab = (tab: ContactProfileTab) => {
    if (selectedIdentifier) onNavigateContact(selectedIdentifier, tab);
  };

  useEffect(() => {
    if (!hasSelectedContact) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseContact();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [hasSelectedContact, onCloseContact]);

  return <div className="contacts-page">
    <SectionTitle eyebrow="GESTÃO DE TERCEIROS" title="Clientes e fornecedores" description="Cadastro centralizado de entidades, saldos e documentos da empresa.">
      <span className="contact-mvp-badge">MVP</span>
      <button className="button button-outline" type="button" onClick={() => downloadReportCsv("kima-contactos.csv", ["Nome", "Tipo", "NIF", "E-mail", "Telefone", "Condição de pagamento", "Conta cliente", "Conta fornecedor", "Estado"], filteredContacts.map(({ contact }) => [contact.name, contact.kind, contact.nif, contact.email, contact.phone, contact.paymentTerms, contact.customerAccountCode, contact.supplierAccountCode, contact.registered ? contact.active ? "Ativo" : "Inativo" : "Por registar"]))}><Icon name="download" size={16} /> Exportar CSV</button>
      <button className="button button-primary" type="button" onClick={() => setContactModal(null)}><Icon name="plus" size={16} /> Adicionar contacto</button>
    </SectionTitle>
    {selectedContact && <div className="contact-profile-overlay">
      <button className="contact-profile-backdrop" type="button" aria-label="Fechar perfil do contacto" onClick={onCloseContact} />
      <aside className="contact-profile-drawer" role="dialog" aria-modal="true" aria-label={`Perfil da entidade ${selectedContact.name}`}>
        <div className="contact-profile-drawer-toolbar"><button className="icon-button" type="button" aria-label="Fechar perfil do contacto" onClick={onCloseContact}><Icon name="close" size={20} /></button></div>
        <ContactProfile contact={selectedContact} contacts={contacts} dues={dues} movements={movements} journalEntries={journalEntries} tab={selectedTab} onTabChange={changeContactTab} onEdit={() => setContactModal(selectedContact)} onToggleContact={onToggleContact} onCreateDue={onCreateDue} />
      </aside>
    </div>}
    <div className="contacts-summary">
      <div className="contacts-summary-card">
        <div className="contacts-summary-heading"><span>Total de clientes</span><span className="contacts-summary-icon stat-icon blue"><Icon name="users" size={16} /></span></div>
        <strong className="contacts-summary-value">{registeredClients}</strong>
        <small><strong>{activeClients}</strong> ativos</small>
      </div>
      <div className="contacts-summary-card">
        <div className="contacts-summary-heading"><span>Total de fornecedores</span><span className="contacts-summary-icon stat-icon purple"><Icon name="receipt" size={16} /></span></div>
        <strong className="contacts-summary-value">{registeredSuppliers}</strong>
        <small><strong>{activeSuppliers}</strong> ativos</small>
      </div>
      <div className="contacts-summary-card">
        <div className="contacts-summary-heading"><span>A receber</span><span className="contacts-summary-icon stat-icon green"><Icon name="arrow-down" size={16} /></span></div>
        <strong className="contacts-summary-value income-amount">{currency(openReceivables)}</strong>
        <small>Saldo pendente de clientes</small>
      </div>
      <div className="contacts-summary-card">
        <div className="contacts-summary-heading"><span>A pagar</span><span className="contacts-summary-icon stat-icon orange"><Icon name="arrow-up" size={16} /></span></div>
        <strong className="contacts-summary-value expense-amount">{currency(openPayables)}</strong>
        <small>Saldo pendente de fornecedores</small>
      </div>
    </div>
    <section className="panel contacts-panel">
      <div className="contacts-toolbar">
        <div className="contacts-toolbar-primary">
          <div className="report-group-tabs" role="tablist" aria-label="Tipo de contacto">{(["Todos", "Cliente", "Fornecedor", "Ambos"] as const).map((kind) => <button type="button" role="tab" aria-selected={kindFilter === kind} className={kindFilter === kind ? "active" : ""} onClick={() => { setKindFilter(kind); setCurrentPage(1); }} key={kind}><span>{kind === "Todos" ? "Todos" : kind === "Cliente" ? "Clientes" : kind === "Fornecedor" ? "Fornecedores" : "Ambos"}</span><small>({contactTabCounts[kind]})</small></button>)}</div>
          <label className="contacts-search"><Icon name="search" size={16} /><input type="search" placeholder="Pesquisar nome, NIF ou contacto..." value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} /></label>
        </div>
        <div className="contacts-toolbar-filters">
          <div className="contacts-filter-select"><span>Estado:</span><SearchableSelect className="contacts-modern-select contacts-status-select" value={statusFilter} onChange={(value) => { setStatusFilter(value); setCurrentPage(1); }} ariaLabel="Filtrar por estado" portalMenu options={["Todos", "Ativos", "Inativos", "Por registar"]} /></div>
          <div className="contacts-filter-select"><SearchableSelect className="contacts-modern-select contacts-entity-select" value={entityTypeFilter} onChange={(value) => { setEntityTypeFilter(value as "Todos" | ContactEntityType); setCurrentPage(1); }} ariaLabel="Filtrar por tipo de entidade" portalMenu options={[{ value: "Todos", label: "Tipo de entidade" }, "Empresa", "Particular"]} /></div>
          <div className="contacts-advanced-filter" ref={advancedFiltersRef}>
            <button type="button" className={`contacts-advanced-trigger${advancedFiltersOpen ? " is-open" : ""}`} aria-expanded={advancedFiltersOpen} aria-controls="contacts-advanced-filters" onClick={() => setAdvancedFiltersOpen((open) => !open)}><Icon name="filter" size={14} /> Filtros avançados{activeAdvancedFiltersCount > 0 && <span>{activeAdvancedFiltersCount}</span>}</button>
            {advancedFiltersOpen && <div className="contacts-advanced-menu" id="contacts-advanced-filters" role="group" aria-label="Filtros avançados">
              <strong>Mostrar entidades</strong>
              <label><input type="checkbox" checked={hasDocumentsFilter} onChange={(event) => { setHasDocumentsFilter(event.target.checked); setCurrentPage(1); }} /><span>Com documentos</span></label>
              <label><input type="checkbox" checked={hasOpenBalanceFilter} onChange={(event) => { setHasOpenBalanceFilter(event.target.checked); setCurrentPage(1); }} /><span>Com saldo pendente</span></label>
            </div>}
          </div>
        </div>
      </div>
      <div className="table-scroll contacts-table-scroll"><table className="data-table contacts-table"><thead><tr><th>ENTIDADE</th><th>TIPO</th><th>NIF / CONTACTO</th><th>DOCUMENTOS</th><th>A RECEBER</th><th>A PAGAR</th><th>ESTADO</th><th>AÇÕES</th></tr></thead><tbody>{pageContacts.map(({ contact, documents, receivable, payable }) => {
          const stateLabel = contact.registered ? contact.active ? "Ativo" : "Inativo" : "Por registar";
          const location = [contact.city || contact.province, contact.country].filter(Boolean).join(", ");
          const initials = contact.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
          const isCustomer = contact.kind === "Cliente" || contact.kind === "Ambos";
          const isSupplier = contact.kind === "Fornecedor" || contact.kind === "Ambos";
          return <tr key={contact.id}>
            <td><button className="contact-name-button" type="button" onClick={() => onNavigateContact({ kind: "id", value: contact.id }, "Resumo")}><span className="contact-avatar">{initials}</span><span><strong>{contact.name}</strong><small>{location || "Localização não informada"}</small></span></button></td>
            <td><span className={`contact-type-pill ${contact.kind === "Cliente" ? "contact-type-client" : contact.kind === "Fornecedor" ? "contact-type-supplier" : "contact-type-both"}`}>{contact.kind}</span></td>
            <td><span className="contact-nif">{contact.nif || "—"}</span><small className="contact-table-subline">{contact.phone || contact.email || "Sem contacto"}</small></td>
            <td>{documents.length} {documents.length === 1 ? "doc" : "docs"}</td><td className="income-amount">{isCustomer ? currency(receivable) : "—"}</td><td className="expense-amount">{isSupplier ? currency(payable) : "—"}</td>
            <td><span className={`contact-status-pill ${stateLabel === "Ativo" ? "contact-status-active" : stateLabel === "Inativo" ? "contact-status-inactive" : "contact-status-unregistered"}`}>{stateLabel}</span></td>
            <td><div className="contact-row-actions" ref={openContactActionsId === contact.id ? contactActionsRef : null}>
              <button type="button" className="contact-row-menu-trigger" aria-label={`Ações para ${contact.name}`} aria-haspopup="menu" aria-controls="contacts-row-actions-menu" aria-expanded={openContactActionsId === contact.id} onClick={(event) => {
                if (openContactActionsId === contact.id) {
                  setOpenContactActionsId(null);
                  return;
                }
                const bounds = event.currentTarget.getBoundingClientRect();
                const menuHeight = contact.registered ? 104 : 44;
                setContactActionsPosition({
                  top: bounds.bottom + menuHeight + 4 <= window.innerHeight ? bounds.bottom + 4 : Math.max(8, bounds.top - menuHeight - 4),
                  left: Math.max(8, Math.min(bounds.right - 148, window.innerWidth - 156)),
                });
                setOpenContactActionsId(contact.id);
              }}><Icon name="more" size={16} /></button>
            </div></td>
          </tr>;
        })}</tbody></table>{filteredContacts.length === 0 && <div className="list-empty-state"><span>Nenhuma entidade corresponde aos filtros.</span><button className="text-button" type="button" onClick={() => { setKindFilter("Todos"); setStatusFilter("Todos"); setEntityTypeFilter("Todos"); setHasDocumentsFilter(false); setHasOpenBalanceFilter(false); setSearch(""); setCurrentPage(1); }}>Limpar filtros</button></div>}</div>
      {openActionsContact && contactActionsPosition && typeof document !== "undefined" && createPortal(<div ref={contactActionsMenuRef} className="contact-row-menu" id="contacts-row-actions-menu" role="menu" aria-label={`Ações para ${openActionsContact.name}`} style={{ top: contactActionsPosition.top, left: contactActionsPosition.left }}>
        <button type="button" role="menuitem" onClick={() => { setOpenContactActionsId(null); onNavigateContact({ kind: "id", value: openActionsContact.id }, "Resumo"); }}>Ver perfil</button>
        {openActionsContact.registered && <button type="button" role="menuitem" onClick={() => { setOpenContactActionsId(null); setContactModal(openActionsContact); }}>Editar</button>}
        {openActionsContact.registered && <button type="button" role="menuitem" onClick={() => { setOpenContactActionsId(null); onToggleContact(openActionsContact.id); }}>{openActionsContact.active ? "Desativar" : "Ativar"}</button>}
      </div>, document.body)}
      <div className="contacts-pagination">
        <div className="contacts-pagination-summary"><span>A mostrar <strong>{pageStart}–{pageEnd}</strong> de <strong>{filteredContacts.length}</strong> entidades</span><label>Itens por página:<SearchableSelect className="contacts-page-size-select" value={String(pageSize)} onChange={(value) => { setPageSize(Number(value)); setCurrentPage(1); }} ariaLabel="Itens por página" portalMenu options={["10", "20", "50"]} /></label></div>
        <nav className="contacts-pagination-controls" aria-label="Paginação de entidades">
          <button type="button" aria-label="Página anterior" disabled={displayedPage === 1} onClick={() => setCurrentPage((page) => Math.max(1, Math.min(pageCount, page - 1)))}>‹</button>
          {paginationItems.map((item) => typeof item === "number"
            ? <button type="button" key={item} className={item === displayedPage ? "is-current" : ""} aria-current={item === displayedPage ? "page" : undefined} aria-label={`Página ${item}`} onClick={() => setCurrentPage(item)}>{item}</button>
            : <span className="contacts-pagination-ellipsis" key={item}>…</span>)}
          <button type="button" aria-label="Página seguinte" disabled={displayedPage >= pageCount} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}>›</button>
        </nav>
      </div>
    </section>
    {contactModal !== undefined && <ContactModal contact={contactModal} contacts={contacts} onClose={() => setContactModal(undefined)} onOpenExisting={openExistingContact} onSave={saveContact} />}
  </div>;
}

type ReportGroup = "Financeiros" | "Contabilísticos" | "Gestão";
const reportGroupOptions = ["Todos", "Financeiros", "Contabilísticos", "Gestão"] as const;

type ReportDefinition = {
  id: ReportRouteId;
  title: string;
  description: string;
  usage: string;
  group: ReportGroup;
  icon: IconName;
  tone: string;
};

const availableReports: ReportDefinition[] = [
  { id: "profit-loss", title: "Demonstração de resultados", description: "Receitas, custos e resultado do período com base nos lançamentos contabilizados.", usage: "Análise de desempenho", group: "Financeiros", icon: "chart", tone: "report-blue" },
  { id: "cash-flow", title: "Fluxo de caixa", description: "Entradas e saídas registadas nas contas financeiras, excluindo transferências internas.", usage: "Liquidez e tesouraria", group: "Financeiros", icon: "arrows", tone: "report-purple" },
  { id: "income-expense", title: "Mapa de receitas e despesas", description: "Valores por conta do PGC, com percentagens e evolução mensal.", usage: "Comparação por conta", group: "Financeiros", icon: "chart", tone: "report-yellow" },
  { id: "trial-balance", title: "Balancete", description: "Saldos de abertura, movimentos e saldos finais por conta do PGC.", usage: "Conferência contabilística", group: "Contabilísticos", icon: "book", tone: "report-green" },
  { id: "balance-sheet", title: "Balanço", description: "Posição de ativos, passivos e capitais próprios à data selecionada.", usage: "Posição financeira", group: "Contabilísticos", icon: "wallet", tone: "report-orange" },
  { id: "general-journal", title: "Diário geral", description: "Consulta cronológica dos lançamentos contabilizados e respetivas linhas.", usage: "Histórico de lançamentos", group: "Contabilísticos", icon: "receipt", tone: "report-pink" },
  { id: "general-ledger", title: "Razão geral", description: "Movimentos e saldo acumulado de cada conta contabilística.", usage: "Movimento por conta", group: "Contabilísticos", icon: "book", tone: "report-blue" },
  { id: "receivables", title: "Contas a receber", description: "Documentos pendentes de clientes e valores ainda por liquidar.", usage: "Cobranças pendentes", group: "Gestão", icon: "arrow-down", tone: "report-green" },
  { id: "payables", title: "Contas a pagar", description: "Obrigações pendentes, vencimentos e pagamentos por liquidar.", usage: "Pagamentos pendentes", group: "Gestão", icon: "arrow-up", tone: "report-orange" },
  { id: "aging", title: "Antiguidade de saldos", description: "Distribuição de valores em aberto por dias de atraso.", usage: "Risco de atraso", group: "Gestão", icon: "calendar", tone: "report-purple" },
  { id: "bank-statement", title: "Extrato de caixa e bancos", description: "Movimentos por conta financeira, incluindo transferências internas.", usage: "Conciliação de contas", group: "Gestão", icon: "bank", tone: "report-yellow" },
];

function createReportDemoData(today: string) {
  const todayDate = new Date(`${today}T12:00:00`);
  const dateOffset = (days: number) => {
    const date = new Date(todayDate);
    date.setDate(date.getDate() + days);
    return toISODate(date);
  };
  const accountNames = new Map([
    ["11.1", "Banco BAI"],
    ["11.2", "Caixa principal"],
    ["31.1", "Clientes nacionais"],
    ["32.1", "Fornecedores nacionais"],
    ["45.1", "Contas correntes"],
    ["61.1", "Prestação de serviços"],
    ["62.1", "Venda de mercadorias"],
    ["62.2", "Outras vendas"],
    ["71.1", "Custos de pessoal"],
    ["72.1", "Fornecimentos externos"],
    ["73.1", "Serviços externos"],
    ["74.1", "Impostos e taxas"],
  ]);
  const journalEntries: PostedJournalEntry[] = [
    { id: "demo-entry-1", entryNumber: 1001, date: dateOffset(-28), description: "Fatura de prestação de serviços", journalId: "demo-journal-sales", journalCode: "VND", journal: "Vendas", numberingPeriod: "2026", documentNumber: "FT 2026/001", sourceDocument: "Fatura", reference: "FT-001", attachmentName: "", status: "Contabilizado", lines: [{ id: "demo-line-1", accountCode: "31.1", debit: 4500000, credit: 0 }, { id: "demo-line-2", accountCode: "61.1", debit: 0, credit: 4500000 }] },
    { id: "demo-entry-2", entryNumber: 1002, date: dateOffset(-22), description: "Venda de mercadorias", journalId: "demo-journal-sales", journalCode: "VND", journal: "Vendas", numberingPeriod: "2026", documentNumber: "FT 2026/002", sourceDocument: "Fatura", reference: "FT-002", attachmentName: "", status: "Contabilizado", lines: [{ id: "demo-line-3", accountCode: "31.1", debit: 7800000, credit: 0 }, { id: "demo-line-4", accountCode: "62.1", debit: 0, credit: 7800000 }] },
    { id: "demo-entry-3", entryNumber: 1003, date: dateOffset(-16), description: "Pagamento de salários", journalId: "demo-journal-cash", journalCode: "CX", journal: "Caixa", numberingPeriod: "2026", documentNumber: "PG 2026/003", sourceDocument: "Pagamento", reference: "PG-003", attachmentName: "", status: "Contabilizado", lines: [{ id: "demo-line-5", accountCode: "71.1", debit: 2200000, credit: 0 }, { id: "demo-line-6", accountCode: "11.1", debit: 0, credit: 2200000 }] },
    { id: "demo-entry-4", entryNumber: 1004, date: dateOffset(-11), description: "Fornecimentos e serviços externos", journalId: "demo-journal-cash", journalCode: "CX", journal: "Caixa", numberingPeriod: "2026", documentNumber: "PG 2026/004", sourceDocument: "Pagamento", reference: "PG-004", attachmentName: "", status: "Contabilizado", lines: [{ id: "demo-line-7", accountCode: "72.1", debit: 3100000, credit: 0 }, { id: "demo-line-8", accountCode: "11.1", debit: 0, credit: 3100000 }] },
    { id: "demo-entry-5", entryNumber: 1005, date: dateOffset(-7), description: "Recebimento de cliente", journalId: "demo-journal-bank", journalCode: "BN", journal: "Banco", numberingPeriod: "2026", documentNumber: "RC 2026/005", sourceDocument: "Recebimento", reference: "RC-005", attachmentName: "", status: "Contabilizado", lines: [{ id: "demo-line-9", accountCode: "11.1", debit: 3200000, credit: 0 }, { id: "demo-line-10", accountCode: "31.1", debit: 0, credit: 3200000 }] },
    { id: "demo-entry-6", entryNumber: 1006, date: dateOffset(-3), description: "Compra de serviços", journalId: "demo-journal-cash", journalCode: "CX", journal: "Caixa", numberingPeriod: "2026", documentNumber: "PG 2026/006", sourceDocument: "Pagamento", reference: "PG-006", attachmentName: "", status: "Contabilizado", lines: [{ id: "demo-line-11", accountCode: "73.1", debit: 980000, credit: 0 }, { id: "demo-line-12", accountCode: "11.1", debit: 0, credit: 980000 }] },
  ];
  const financeAccounts: FinanceAccount[] = [
    { id: "demo-bank", name: "Banco BAI", detail: "Conta à ordem", balance: 8400000, icon: "bank", tone: "blue", kind: "Banco", institution: "BAI", accountNumber: "001234567", iban: "AO06 0000 0000 0000 0000 0000", currency: "AOA", ledgerAccountCode: "11.1", active: true, openingDate: dateOffset(-90) },
    { id: "demo-cash", name: "Caixa principal", detail: "Caixa operacional", balance: 1250000, icon: "wallet", tone: "green", kind: "Caixa", institution: "Kima Finance", accountNumber: "CAIXA-01", iban: "", currency: "AOA", ledgerAccountCode: "11.2", active: true, openingDate: dateOffset(-90) },
  ];
  const financeMovements: FinanceMovement[] = [
    { id: "demo-movement-1", accountId: "demo-bank", date: dateOffset(-25), description: "Recebimento de cliente", type: "Recebimento", direction: "Entrada", amount: 4500000, category: "Receitas", reference: "RC-001", reconciled: true },
    { id: "demo-movement-2", accountId: "demo-bank", date: dateOffset(-16), description: "Pagamento de salários", type: "Pagamento", direction: "Saída", amount: 2200000, category: "Pessoal", reference: "PG-003", reconciled: true },
    { id: "demo-movement-3", accountId: "demo-bank", date: dateOffset(-11), description: "Fornecimentos externos", type: "Pagamento", direction: "Saída", amount: 3100000, category: "Fornecimentos", reference: "PG-004", reconciled: true },
    { id: "demo-movement-4", accountId: "demo-cash", date: dateOffset(-7), description: "Recebimento em caixa", type: "Recebimento", direction: "Entrada", amount: 850000, category: "Receitas", reference: "RC-005", reconciled: false },
    { id: "demo-movement-5", accountId: "demo-cash", date: dateOffset(-3), description: "Compra de serviços", type: "Pagamento", direction: "Saída", amount: 980000, category: "Serviços", reference: "PG-006", reconciled: true },
  ];
  const financeDues: FinanceDue[] = [
    { id: "demo-due-1", internalNumber: "RC-001", title: "Prestação de serviços", documentNumber: "FT 2026/001", counterparty: "Angola Telecom", issueDate: dateOffset(-28), dueDate: dateOffset(-5), amount: 4500000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "31.1" },
    { id: "demo-due-2", internalNumber: "RC-002", title: "Venda de mercadorias", documentNumber: "FT 2026/002", counterparty: "Grupo BAI", issueDate: dateOffset(-22), dueDate: dateOffset(12), amount: 7800000, paidAmount: 3200000, direction: "A receber", status: "Parcialmente pago", counterAccountCode: "31.1" },
    { id: "demo-due-3", internalNumber: "RC-003", title: "Consultoria tecnológica", documentNumber: "FT 2026/006", counterparty: "Unitel, SA", issueDate: dateOffset(-10), dueDate: dateOffset(25), amount: 2350000, paidAmount: 0, direction: "A receber", status: "Pendente", counterAccountCode: "31.1" },
    { id: "demo-due-4", internalNumber: "PG-001", title: "Serviços de comunicação", documentNumber: "FAC 44521", counterparty: "Africell Angola", issueDate: dateOffset(-18), dueDate: dateOffset(-8), amount: 980000, paidAmount: 0, direction: "A pagar", status: "Pendente", counterAccountCode: "32.1" },
    { id: "demo-due-5", internalNumber: "PG-002", title: "Licenças de software", documentNumber: "INV-8821", counterparty: "Microsoft Angola", issueDate: dateOffset(-12), dueDate: dateOffset(8), amount: 1450000, paidAmount: 500000, direction: "A pagar", status: "Parcialmente pago", counterAccountCode: "32.1" },
  ];
  return { journalEntries, financeAccounts, financeMovements, financeDues, accountNames };
}

function toISODate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getReportDateRange(period: string, startDate: string, endDate: string, allDates: string[]) {
  const today = new Date(`${getLocalDateString()}T12:00:00`);
  const todayISO = toISODate(today);
  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const monthRange = (offset: number) => {
    const first = new Date(today.getFullYear(), today.getMonth() + offset, 1, 12);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12);
    return { start: toISODate(first), end: toISODate(last) };
  };

  if (period === "Este mês") return { start: toISODate(currentMonthStart), end: todayISO };
  if (period === "Mês anterior") return monthRange(-1);
  if (period === "Este trimestre") {
    const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
    return { start: toISODate(new Date(today.getFullYear(), quarterStartMonth, 1, 12)), end: todayISO };
  }
  if (period === "Este ano") return { start: `${today.getFullYear()}-01-01`, end: todayISO };
  if (period === "Ano anterior") return { start: `${today.getFullYear() - 1}-01-01`, end: `${today.getFullYear() - 1}-12-31` };
  if (period === "Personalizado") return { start: startDate || allDates[0] || todayISO, end: endDate || allDates[allDates.length - 1] || todayISO };
  return { start: allDates[0] || todayISO, end: allDates[allDates.length - 1] || todayISO };
}

function formatReportDate(value: string) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-AO", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(year, month - 1, day, 12));
}

function downloadReportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const csv = `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCell).join(";")).join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReportTable({ headers, rows, emptyMessage = "Não existem dados para os filtros selecionados." }: { headers: string[]; rows: React.ReactNode[][]; emptyMessage?: string }) {
  return <div className="report-table-scroll">{rows.length > 0 ? <table className="report-data-table"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell ?? "—"}</td>)}</tr>)}</tbody></table> : <div className="empty-report">{emptyMessage}</div>}</div>;
}

function DemoAccountantModal({ onClose, onSave }: {
  onClose: () => void;
  onSave: (draft: DemoAccountantDraft) => Promise<string | null>;
}) {
  useEscapeKey(onClose);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    const result = await onSave({ name: name.trim(), email: email.trim().toLowerCase() });
    setPending(false);
    if (result) {
      setError(result);
      return;
    }
    onClose();
  };

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal demo-accountant-modal" role="dialog" aria-modal="true" aria-labelledby="demo-accountant-title">
      <div className="modal-header"><div><span className="eyebrow">ACESSOS · APPWRITE TEAMS</span><h2 id="demo-accountant-title">Convidar contabilista</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
      <form onSubmit={submit}>
        <label className="form-label">Nome completo<input autoComplete="name" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} required /></label>
        <label className="form-label">E-mail<input autoComplete="email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} required /></label>
        <label className="form-label">Perfil<input value="Contabilista" readOnly /></label>
        <div className="demo-accountant-notice">Será enviado um convite real por e-mail através do Appwrite Teams para aceder à empresa.</div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose} disabled={pending}>Cancelar</button><button type="submit" className="button button-primary" disabled={pending}><Icon name="plus" size={16} /> {pending ? "A enviar convite..." : "Enviar convite"}</button></div>
      </form>
    </div>
  </div>;
}

function LedgerAccountModal({ onClose, onSave }: {
  onClose: () => void;
  onSave: (account: JournalAccount) => string | null;
}) {
  useEscapeKey(onClose);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [classCode, setClassCode] = useState("7");
  const [nature, setNature] = useState<"Devedora" | "Credora">("Devedora");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanCode = code.trim();
    const cleanName = name.trim();
    if (!/^[1-8](\.[0-9]+)+$/.test(cleanCode)) {
      setError("Use um código PGC válido começado pela classe (ex.: 7.6 ou 6.2.1).");
      return;
    }
    if (!cleanCode.startsWith(`${classCode}.`)) {
      setError(`O código deve começar por ${classCode}. para corresponder à classe selecionada.`);
      return;
    }
    if (!cleanName) {
      setError("Indique a designação da conta.");
      return;
    }
    const result = onSave({
      code: cleanCode,
      name: cleanName,
      classCode,
      nature,
      detail: detail.trim() || accountClasses.find((c) => c.code === classCode)?.name || "PGC Angola",
      keywords: cleanName.toLocaleLowerCase("pt-AO").split(/\s+/).filter((w) => w.length > 2),
      active: true,
      postingAllowed: true,
    });
    if (result) {
      setError(result);
      return;
    }
    onClose();
  };

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal demo-accountant-modal" role="dialog" aria-modal="true" aria-labelledby="ledger-account-title">
      <div className="modal-header"><div><span className="eyebrow">CONTABILIDADE · PGC ANGOLA</span><h2 id="ledger-account-title">Nova subconta PGC</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={20} /></button></div>
      <form onSubmit={submit}>
        <div className="journal-config-grid">
          <label className="form-label">Classe PGC<select value={classCode} onChange={(event) => {
            const nextClass = event.target.value;
            setClassCode(nextClass);
            setNature(["1", "2", "4", "7"].includes(nextClass) ? "Devedora" : "Credora");
            setError("");
          }}>{accountClasses.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select></label>
          <label className="form-label">Código *<input value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} placeholder={`Ex.: ${classCode}.6`} required /></label>
        </div>
        <label className="form-label">Designação *<input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="Ex.: Combustíveis e lubrificantes" required /></label>
        <div className="journal-config-grid">
          <label className="form-label">Natureza<select value={nature} onChange={(event) => setNature(event.target.value as "Devedora" | "Credora")}><option value="Devedora">Devedora</option><option value="Credora">Credora</option></select></label>
          <label className="form-label">Detalhe (opcional)<input value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="Ex.: Despesas operacionais" /></label>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><Icon name="plus" size={16} /> Criar subconta</button></div>
      </form>
    </div>
  </div>;
}

    function SettingsPage({ settings, diaries, financeAccounts, accountants, accountantInviteLink, selectedId, onSelectOption, onSaveSettings, onSaveDiary, onToggleDiary, onSaveFinanceAccount, onToggleFinanceAccount, onAddAccountant, onManageAccountant, onRemoveAccountant, onSaveLedgerAccount, onToggleLedgerAccount }: {
      settings: AppSettings;
      diaries: AccountingJournal[];
      financeAccounts: FinanceAccount[];
      accountants: TeamMember[];
      accountantInviteLink: string;
      selectedId: string | null;
      onSelectOption: (id: string | null) => void;
      onSaveSettings: (settings: AppSettings) => string | null;
      onSaveDiary: (journal: AccountingJournalPayload, diaryId?: string) => void;
      onToggleDiary: (diaryId: string) => void;
      onSaveFinanceAccount: (account: FinanceAccountDraft, accountId?: string) => string | null;
      onToggleFinanceAccount: (accountId: string) => void;
      onAddAccountant: (draft: DemoAccountantDraft) => Promise<string | null>;
      onManageAccountant: (email: string, action: "activate" | "disable") => Promise<string | null>;
      onRemoveAccountant: (membershipId: string) => Promise<string | null>;
      onSaveLedgerAccount: (account: JournalAccount) => string | null;
      onToggleLedgerAccount: (code: string) => void;
    }) {
      const journalAccounts = useContext(LedgerAccountsContext);
      const [showLedgerModal, setShowLedgerModal] = useState(false);
      const [draft, setDraft] = useState(settings);
      const [feedback, setFeedback] = useState("");
      const [saved, setSaved] = useState(false);
      const [journalDraft, setJournalDraft] = useState<AccountingJournal | null>(null);
      const [showJournalModal, setShowJournalModal] = useState(false);
      const [financeDraft, setFinanceDraft] = useState<FinanceAccount | null>(null);
      const [showFinanceModal, setShowFinanceModal] = useState(false);
      const [showAccountantModal, setShowAccountantModal] = useState(false);
      const [newClosedPeriod, setNewClosedPeriod] = useState("");
      const selectedOption = configurationCatalog.find((option) => option.id === selectedId);
      const groups = ["Empresa", "Acessos", "Contabilidade", "Financeiro", "Preferências"] as const;
      const settingsNavigation = (
        <aside className="settings-workspace-nav panel">
          <div className="settings-workspace-nav-heading">
            <span className="settings-workspace-overline">Administração</span>
            <strong>Áreas de configuração</strong>
          </div>
          <nav className="settings-workspace-nav-list" aria-label="Áreas de configuração">
            {groups.map((group) => {
              const options = configurationCatalog.filter((option) => option.group === group);
              return options.length > 0 ? <section className="settings-workspace-group" key={group}>
                <h2>{group}</h2>
                {options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`settings-workspace-link${selectedOption?.id === option.id ? " active" : ""}`}
                    onClick={() => onSelectOption(option.id)}
                    aria-current={selectedOption?.id === option.id ? "page" : undefined}
                  >
                    <span className={`settings-workspace-link-icon settings-catalog-icon-${group === "Preferências" || group === "Acessos" ? "acesso" : group.toLocaleLowerCase("pt-AO")}`}>
                      <Icon name={option.icon} size={16} />
                    </span>
                    <span className="settings-workspace-link-copy">
                      <strong>{option.title}</strong>
                      <small>{option.description}</small>
                    </span>
                    <span className="settings-workspace-link-arrow" aria-hidden="true">›</span>
                  </button>
                ))}
              </section> : null;
            })}
          </nav>
          <div className="settings-workspace-help">
            <span className="settings-workspace-help-icon"><Icon name="help" size={16} /></span>
            <span><strong>Precisa de ajuda?</strong><small>Escolha uma área para consultar ou atualizar as definições da empresa.</small></span>
          </div>
        </aside>
      );

      const saveSettingsDraft = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const cleaned: AppSettings = {
          ...draft,
          company: {
            ...draft.company,
            name: draft.company.name.trim(),
            nif: draft.company.nif.trim(),
            phone: draft.company.phone.trim(),
            email: draft.company.email.trim(),
            address: draft.company.address.trim(),
            province: draft.company.province.trim(),
          },
        };
        if (!cleaned.company.name || !cleaned.company.nif) {
          setFeedback("Indique o nome e o NIF da empresa.");
          setSaved(false);
          return;
        }
        if (!/^\d{4}$/.test(cleaned.accounting.fiscalYear)
          || !isValidISODate(cleaned.accounting.exerciseStart)
          || !isValidISODate(cleaned.accounting.exerciseEnd)
          || cleaned.accounting.exerciseStart > cleaned.accounting.exerciseEnd) {
          setFeedback("O período do exercício está inválido.");
          setSaved(false);
          return;
        }
        cleaned.accounting.closedPeriods = Array.from(new Set(cleaned.accounting.closedPeriods ?? [])).sort();
        const startMonth = cleaned.accounting.exerciseStart.slice(0, 7);
        const endMonth = cleaned.accounting.exerciseEnd.slice(0, 7);
        if (cleaned.accounting.closedPeriods.some((period) => !/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || period < startMonth || period > endMonth)) {
          setFeedback("Os períodos bloqueados devem estar dentro do exercício configurado.");
          setSaved(false);
          return;
        }
        const error = onSaveSettings(cleaned);
        if (error) {
          setFeedback(error);
          setSaved(false);
          return;
        }
        setDraft(cleaned);
        setFeedback(selectedOption?.id === "exercicios"
          ? "Exercício e períodos guardados."
          : selectedOption?.id === "preferencias"
            ? "Preferências guardadas."
            : "Dados guardados.");
        setSaved(true);
      };
      const updateCompany = (field: keyof AppSettings["company"], value: string) => {
        setDraft((current) => ({ ...current, company: { ...current.company, [field]: value } }));
        setFeedback("");
        setSaved(false);
      };
      const updatePreference = (field: keyof AppSettings["preferences"], value: string | boolean) => {
        setDraft((current) => ({ ...current, preferences: { ...current.preferences, [field]: value } }));
        setFeedback("");
        setSaved(false);
      };
      const updateAccounting = (field: keyof AppSettings["accounting"], value: string | boolean | string[]) => {
        setDraft((current) => ({ ...current, accounting: { ...current.accounting, [field]: value } }));
        setFeedback("");
        setSaved(false);
      };
      const addClosedPeriod = () => {
        if (!newClosedPeriod) {
          setFeedback("Selecione o mês que pretende bloquear.");
          setSaved(false);
          return;
        }
        if ((draft.accounting.closedPeriods ?? []).includes(newClosedPeriod)) {
          setFeedback("Este período já está na lista.");
          setSaved(false);
          return;
        }
        updateAccounting("closedPeriods", [...(draft.accounting.closedPeriods ?? []), newClosedPeriod].sort());
        setNewClosedPeriod("");
      };
      const removeClosedPeriod = (period: string) => {
        updateAccounting("closedPeriods", (draft.accounting.closedPeriods ?? []).filter((item) => item !== period));
      };
      const settingsDetailHeader = (group: string, title: string, description: string) => (
        <div className="settings-detail-heading">
          <div className="settings-detail-heading-copy">
            <span>{group}</span>
            <h1 id="settings-detail-title">{title}</h1>
            <p>{description}</p>
          </div>
          <span className="settings-status">Configuração</span>
        </div>
      );

      const renderSelectedOption = () => {
        if (!selectedOption) return null;
        const backButton = <PageBackLink label="Visão geral das configurações" onClick={() => onSelectOption(null)} />;
        if (selectedOption.id === "empresa") {
          return <form className="settings-page settings-detail-page" onSubmit={saveSettingsDraft}>
            {backButton}
            <section className="panel settings-panel settings-detail-panel" aria-labelledby="settings-detail-title">
              {settingsDetailHeader("Empresa", "Dados da empresa", "Informações utilizadas em documentos, relatórios e identificação da conta.")}
              <div className="settings-form-grid">
                <label className="form-label settings-field-wide">Nome da empresa *<input value={draft.company.name} onChange={(event) => updateCompany("name", event.target.value)} required /></label>
                <label className="form-label">NIF *<input value={draft.company.nif} onChange={(event) => updateCompany("nif", event.target.value)} required /></label>
                <label className="form-label">Telefone<input value={draft.company.phone} onChange={(event) => updateCompany("phone", event.target.value)} /></label>
                <label className="form-label settings-field-wide">E-mail financeiro<input type="email" value={draft.company.email} onChange={(event) => updateCompany("email", event.target.value)} /></label>
                <label className="form-label settings-field-wide">Morada<input value={draft.company.address} onChange={(event) => updateCompany("address", event.target.value)} /></label>
                <label className="form-label">Província<input value={draft.company.province} onChange={(event) => updateCompany("province", event.target.value)} /></label>
                <label className="form-label">País<input value={draft.company.country} onChange={(event) => updateCompany("country", event.target.value)} /></label>
              </div>
              <div className="settings-detail-footer">
                <div className="settings-feedback" aria-live="polite">{feedback && <span className={saved ? "settings-success" : "settings-error"}>{saved ? "Dados guardados." : feedback}</span>}</div>
                <div className="settings-actions"><button className="button button-outline" type="button" onClick={() => { setDraft(settings); setFeedback(""); setSaved(false); }}>Restaurar</button><button className="button button-primary" type="submit"><Icon name="check" size={16} /> Guardar empresa</button></div>
              </div>
            </section>
          </form>;
        }
        if (selectedOption.id === "preferencias") {
          return <form className="settings-page settings-detail-page" onSubmit={saveSettingsDraft}>
            {backButton}
            <section className="panel settings-panel settings-detail-panel" aria-labelledby="settings-detail-title">
              {settingsDetailHeader("Preferências", "Preferências", "Idioma, formato de datas e alertas da aplicação.")}
              <div className="settings-form-grid">
                <label className="form-label">Idioma<select value={draft.preferences.language} onChange={(event) => updatePreference("language", event.target.value)}><option>Português (Angola)</option><option>Português (Portugal)</option></select></label>
                <label className="form-label">Formato da data<select value={draft.preferences.dateFormat} onChange={(event) => updatePreference("dateFormat", event.target.value)}><option>DD/MM/AAAA</option><option>AAAA-MM-DD</option></select></label>
              </div>
              <div className="settings-toggle-list">
                <label><span><strong>Notificações por e-mail</strong><small>Receber avisos sobre documentos e operações.</small></span><input type="checkbox" checked={draft.preferences.emailNotifications} onChange={(event) => updatePreference("emailNotifications", event.target.checked)} /></label>
                <label><span><strong>Alertas de saldo</strong><small>Notificar quando uma conta atingir o limite.</small></span><input type="checkbox" checked={draft.preferences.balanceAlerts} onChange={(event) => updatePreference("balanceAlerts", event.target.checked)} /></label>
              </div>
              <div className="settings-detail-footer">
                <div className="settings-feedback" aria-live="polite">{feedback && <span className={saved ? "settings-success" : "settings-error"}>{saved ? "Preferências guardadas." : feedback}</span>}</div>
                <div className="settings-actions"><button className="button button-outline" type="button" onClick={() => { setDraft(settings); setFeedback(""); setSaved(false); }}>Restaurar</button><button className="button button-primary" type="submit"><Icon name="check" size={16} /> Guardar preferências</button></div>
              </div>
            </section>
          </form>;
        }
        if (selectedOption.id === "exercicios") {
          const closedPeriods = [...(draft.accounting.closedPeriods ?? [])].sort().reverse();
          return <form className="settings-page settings-detail-page" onSubmit={saveSettingsDraft}>
            {backButton}
            <section className="panel settings-panel settings-detail-panel" aria-labelledby="settings-detail-title">
              {settingsDetailHeader("Empresa", "Exercícios e períodos", "Defina o exercício ativo e os meses encerrados.")}
              <div className="settings-form-grid">
                <label className="form-label">Ano do exercício *<input inputMode="numeric" maxLength={4} value={draft.accounting.fiscalYear} onChange={(event) => updateAccounting("fiscalYear", event.target.value)} required /></label>
                <div className="form-label settings-detail-state">Estado<span className="settings-detail-state-value"><span className="status-pill status-active">Ativo</span></span></div>
                <label className="form-label">Data de início *<input type="date" value={draft.accounting.exerciseStart} onChange={(event) => updateAccounting("exerciseStart", event.target.value)} required /></label>
                <label className="form-label">Data de fim *<input type="date" value={draft.accounting.exerciseEnd} onChange={(event) => updateAccounting("exerciseEnd", event.target.value)} required /></label>
              </div>
              <div className="settings-section-heading settings-period-heading"><div><h2>Períodos encerrados</h2><p>Bloqueie meses para impedir novos lançamentos retroativos.</p></div></div>
              <div className="settings-toggle-list">
                <label><span><strong>Bloquear períodos encerrados</strong><small>Quando ativo, documentos e lançamentos com data num mês bloqueado são rejeitados.</small></span><input type="checkbox" checked={draft.accounting.lockClosedPeriod} onChange={(event) => updateAccounting("lockClosedPeriod", event.target.checked)} /></label>
              </div>
              <div className="settings-form-grid">
                <label className="form-label">Adicionar mês encerrado<input type="month" min={draft.accounting.exerciseStart.slice(0, 7)} max={draft.accounting.exerciseEnd.slice(0, 7)} value={newClosedPeriod} onChange={(event) => setNewClosedPeriod(event.target.value)} /></label>
                <div className="settings-field-action"><button className="button button-outline" type="button" onClick={addClosedPeriod}><Icon name="plus" size={15} /> Adicionar bloqueio</button></div>
              </div>
              <div className="table-scroll">
                {closedPeriods.length > 0
                  ? <table className="data-table configuration-data-table"><thead><tr><th>Período</th><th>Estado</th><th>Ação</th></tr></thead><tbody>
                    {closedPeriods.map((period) => <tr key={period}><td><strong>{new Intl.DateTimeFormat("pt-AO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${period}-01T00:00:00.000Z`))}</strong><small className="journal-line-count">{period}</small></td><td><span className={`status-pill ${draft.accounting.lockClosedPeriod ? "status-active" : "status-inactive"}`}>{draft.accounting.lockClosedPeriod ? "Bloqueado" : "Suspenso"}</span></td><td><button className="category-toggle" type="button" onClick={() => removeClosedPeriod(period)}>Reabrir</button></td></tr>)}
                  </tbody></table>
                  : <div className="settings-detail-note" role="status"><Icon name="calendar" size={16} /><span>Ainda não existem períodos encerrados.</span></div>}
              </div>
              <div className="settings-detail-footer">
                <div className="settings-feedback" aria-live="polite">{feedback && <span className={saved ? "settings-success" : "settings-error"}>{saved ? "Exercício e períodos guardados." : feedback}</span>}</div>
                <div className="settings-actions"><button className="button button-outline" type="button" onClick={() => { setDraft(settings); setNewClosedPeriod(""); setFeedback(""); setSaved(false); }}>Restaurar</button><button className="button button-primary" type="submit"><Icon name="check" size={16} /> Guardar configuração</button></div>
              </div>
            </section>
          </form>;
        }
        if (selectedOption.id === "diarios") {
          return <div className="configuration-detail">
            {backButton}<SectionTitle eyebrow="CONTABILIDADE" title="Diários" description="Gerir e personalizar diários contabilísticos."><button className="button button-primary" type="button" onClick={() => { setJournalDraft(null); setShowJournalModal(true); }}><Icon name="plus" size={16} /> Criar diário</button></SectionTitle>
            <section className="panel configuration-table-panel"><div className="configuration-table-toolbar"><span>{diaries.length} diários configurados</span><span>{diaries.filter((journal) => journal.active).length} ativos</span></div><div className="table-scroll"><table className="data-table configuration-data-table"><thead><tr><th>Código</th><th>Nome</th><th>Tipo</th><th>Numeração</th><th>Estado</th><th>Ações</th></tr></thead><tbody>{diaries.map((journal) => <tr key={journal.id}><td><span className="configuration-code">{journal.code}</span></td><td><strong>{journal.name}</strong></td><td>{journal.type}</td><td>{journal.numberingFrequency}</td><td><span className={`status-pill ${journal.active ? "status-active" : "status-inactive"}`}>{journal.active ? "Ativo" : "Inativo"}</span></td><td><div className="configuration-actions"><button type="button" onClick={() => { setJournalDraft(journal); setShowJournalModal(true); }}>Editar</button><button type="button" onClick={() => onToggleDiary(journal.id)}>{journal.active ? "Desativar" : "Ativar"}</button></div></td></tr>)}</tbody></table></div></section>
            {showJournalModal && <JournalConfigModal diaries={diaries} diary={journalDraft} onClose={() => setShowJournalModal(false)} onSave={(payload, diaryId) => { onSaveDiary(payload, diaryId); setShowJournalModal(false); }} />}
          </div>;
        }
        if (selectedOption.id === "contas-financeiras") {
          return <div className="configuration-detail">
            {backButton}<SectionTitle eyebrow="FINANCEIRO" title="Contas financeiras" description="Caixas e contas bancárias utilizadas na tesouraria."><button className="button button-primary" type="button" onClick={() => { setFinanceDraft(null); setShowFinanceModal(true); }}><Icon name="plus" size={16} /> Adicionar conta</button></SectionTitle>
            <section className="panel configuration-table-panel"><div className="configuration-table-toolbar"><span>{financeAccounts.length} contas configuradas</span><span>{financeAccounts.filter((account) => account.active).length} ativas</span></div><div className="table-scroll"><table className="data-table configuration-data-table"><thead><tr><th>Conta</th><th>Tipo</th><th>Instituição</th><th>Conta PGC</th><th>Saldo</th><th>Estado</th><th>Ações</th></tr></thead><tbody>{financeAccounts.map((account) => <tr key={account.id}><td><strong>{account.name}</strong></td><td>{account.kind}</td><td>{account.institution || "Caixa"}</td><td><span className="configuration-code">{account.ledgerAccountCode}</span></td><td>{currency(account.balance)}</td><td><span className={`status-pill ${account.active ? "status-active" : "status-inactive"}`}>{account.active ? "Ativa" : "Inativa"}</span></td><td><div className="configuration-actions"><button type="button" onClick={() => { setFinanceDraft(account); setShowFinanceModal(true); }}>Editar</button><button type="button" onClick={() => onToggleFinanceAccount(account.id)}>{account.active ? "Desativar" : "Ativar"}</button></div></td></tr>)}</tbody></table></div></section>
            {showFinanceModal && <FinanceAccountModal account={financeDraft} onClose={() => setShowFinanceModal(false)} onSave={(payload, accountId) => { const error = onSaveFinanceAccount(payload, accountId); if (!error) setShowFinanceModal(false); return error; }} />}
          </div>;
        }
        if (selectedOption.id === "equipa-acessos") {
          return <div className="configuration-detail">
            {backButton}<SectionTitle eyebrow="ACESSOS · APPWRITE TEAMS" title="Equipa e acessos" description="Gerir contabilistas e membros convidados para esta empresa."><button className="button button-primary" type="button" onClick={() => setShowAccountantModal(true)}><Icon name="plus" size={16} /> Convidar contabilista</button></SectionTitle>
            <section className="panel configuration-table-panel"><div className="configuration-table-toolbar"><span>{accountants.length} {accountants.length === 1 ? "membro na equipa" : "membros na equipa"}</span><span>Convites protegidos por HMAC · 7 dias</span></div>
              {accountantInviteLink && <div className="account-mapping" style={{ margin: "12px" }}><span>Ligação de primeiro acesso</span><small style={{ wordBreak: "break-all" }}>{accountantInviteLink}</small><button type="button" className="button button-outline button-small" onClick={() => navigator.clipboard.writeText(accountantInviteLink)}>Copiar ligação</button></div>}
              {accountants.length > 0 ? <div className="table-scroll"><table className="data-table configuration-data-table"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Estado de acesso</th><th>Data</th><th>Ações</th></tr></thead><tbody>{accountants.map((member) => <tr key={member.id}><td><strong>{member.name}</strong></td><td>{member.email}</td><td>{member.roles.includes("owner") ? "Proprietário" : "Contabilista"}</td><td><span className={`status-pill ${member.confirm ? "status-active" : "status-demo-accountant"}`}>{member.confirm ? "Ativo" : "Convite pendente"}</span></td><td>{member.invitedAt ? member.invitedAt.split("-").reverse().join("/") : "—"}</td><td>{member.roles.includes("owner") ? <span className="journal-action-note">—</span> : <><button type="button" className="category-toggle" onClick={() => { void onAddAccountant({ name: member.name, email: member.email }); }}>Reenviar</button>{" "}{member.confirm ? <button type="button" className="category-toggle" onClick={() => { void onManageAccountant(member.email, "disable"); }}>Desativar</button> : <button type="button" className="category-toggle" onClick={() => { void onManageAccountant(member.email, "activate"); }}>Ativar</button>}{" "}<button type="button" className="category-toggle" onClick={() => { void onRemoveAccountant(member.id); }}>Remover</button></>}</td></tr>)}</tbody></table></div> : <div className="empty-report">Ainda não existem contabilistas convidados nesta empresa.</div>}
            </section>
            {showAccountantModal && <DemoAccountantModal onClose={() => setShowAccountantModal(false)} onSave={onAddAccountant} />}
          </div>;
        }
        if (selectedOption.id === "plano-de-contas") {
          return <div className="configuration-detail">
            {backButton}<SectionTitle eyebrow="CONTABILIDADE" title="Plano de contas" description="Subcontas PGC Angola guardadas no Appwrite para lançamentos e mapeamentos."><button className="button button-primary" type="button" onClick={() => setShowLedgerModal(true)}><Icon name="plus" size={16} /> Nova subconta PGC</button></SectionTitle>
            <section className="panel configuration-table-panel"><div className="configuration-table-toolbar"><span>{journalAccounts.length} contas disponíveis</span><span>PGC Angola · Appwrite</span></div><div className="table-scroll"><table className="data-table configuration-data-table"><thead><tr><th>Código</th><th>Designação</th><th>Classe</th><th>Natureza</th><th>Estado</th><th>Ações</th></tr></thead><tbody>{journalAccounts.map((account) => <tr key={account.code}><td><span className="configuration-code">{account.code}</span></td><td><strong>{account.name}</strong></td><td>{account.classCode}</td><td>{account.nature}</td><td><span className={`status-pill ${account.active && account.postingAllowed ? "status-active" : "status-inactive"}`}>{account.active && account.postingAllowed ? "Ativa" : "Inativa"}</span></td><td><button type="button" className="category-toggle" onClick={() => onToggleLedgerAccount(account.code)}>{account.active ? "Desativar" : "Ativar"}</button></td></tr>)}</tbody></table></div></section>
            <p className="configuration-demo-note">Esta estrutura segue as classes do PGC Angola (Decreto n.º 82/01) e é partilhada pelos lançamentos, contactos e contas financeiras da empresa.</p>
            {showLedgerModal && <LedgerAccountModal onClose={() => setShowLedgerModal(false)} onSave={onSaveLedgerAccount} />}
          </div>;
        }
        return <div className="configuration-detail">{backButton}<p className="configuration-demo-note">Esta configuração não está disponível nesta versão do MVP.</p></div>;
      };

      const activeFinanceAccounts = financeAccounts.filter((account) => account.active).length;
      const quickOptions = configurationCatalog.filter((option) => ["empresa", "exercicios", "contas-financeiras"].includes(option.id));

      return (
        <div className="settings-workspace">
          {settingsNavigation}
          <div className="settings-workspace-main">
            {selectedOption ? renderSelectedOption() : <div className="settings-overview">
              <SectionTitle eyebrow="ADMINISTRAÇÃO" title="Configurações" description="Visão geral da empresa e atalhos para as definições mais usadas." />
              <section className="settings-overview-banner">
                <div className="settings-overview-banner-copy">
                  <span className="settings-overview-banner-label"><Icon name="settings" size={14} /> Espaço de trabalho da empresa</span>
                  <h2>{settings.company.name || "A sua empresa"}</h2>
                  <p>Gerencie os dados, a contabilidade e as contas financeiras a partir deste espaço.</p>
                </div>
                <button className="button button-primary" type="button" onClick={() => onSelectOption("empresa")}>
                  <Icon name="users" size={15} /> Editar dados da empresa
                </button>
              </section>
              <div className="settings-overview-stats">
                <article className="settings-overview-stat">
                  <span>EXERCÍCIO ATIVO</span>
                  <strong>{settings.accounting.fiscalYear}</strong>
                  <small>{settings.accounting.exerciseStart.split("-").reverse().join("/")} – {settings.accounting.exerciseEnd.split("-").reverse().join("/")}</small>
                </article>
                <article className="settings-overview-stat">
                  <span>CONTAS FINANCEIRAS</span>
                  <strong>{activeFinanceAccounts} <small>ativas</small></strong>
                  <small>{financeAccounts.length} {financeAccounts.length === 1 ? "conta configurada" : "contas configuradas"}</small>
                </article>
                <article className="settings-overview-stat">
                  <span>PREFERÊNCIAS</span>
                  <strong>{settings.preferences.language}</strong>
                  <small>Data no formato {settings.preferences.dateFormat}</small>
                </article>
              </div>
              <section className="settings-overview-quick">
                <div className="settings-overview-heading">
                  <div><h2>Acesso rápido</h2><p>Atalhos para atualizar os dados essenciais da operação.</p></div>
                  <span>3 áreas</span>
                </div>
                <div className="settings-overview-quick-grid">
                  {quickOptions.map((option) => (
                    <button className="settings-overview-quick-card" key={option.id} type="button" onClick={() => onSelectOption(option.id)}>
                      <span className="settings-overview-quick-icon"><Icon name={option.icon} size={18} /></span>
                      <span><strong>{option.title}</strong><small>{option.description}</small></span>
                      <span className="settings-overview-quick-arrow" aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>}
          </div>
        </div>
      );
    }
function ReportsPage({ journalEntries, financeAccounts, financeDues, financeMovements, selectedReportId, onSelectReport }: {
  journalEntries: JournalEntry[];
  financeAccounts: FinanceAccount[];
  financeDues: FinanceDue[];
  financeMovements: FinanceMovement[];
  selectedReportId: string | null;
  onSelectReport: (reportId: string | null) => void;
}) {
  const journalAccounts = useContext(LedgerAccountsContext);
  const [period, setPeriod] = useState("Todo o período");
  const [exercise, setExercise] = useState("Todos");
  const [customStart, setCustomStart] = useState(getLocalDateString());
  const [customEnd, setCustomEnd] = useState(getLocalDateString());
  const [groupFilter, setGroupFilter] = useState<(typeof reportGroupOptions)[number]>("Todos");
  const [search, setSearch] = useState("");
  const [reportView, setReportView] = useState<"grid" | "list">("grid");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [ledgerAccountFilter, setLedgerAccountFilter] = useState("Todas");
  const [financeAccountFilter, setFinanceAccountFilter] = useState("Todas");
  const [expandedEntryId, setExpandedEntryId] = useState<string | null>(null);
  const today = getLocalDateString();
  const reportDataIsEmpty = journalEntries.length === 0 && financeDues.length === 0 && financeMovements.length === 0;
  const demoReportData = reportDataIsEmpty ? createReportDemoData(today) : null;
  const reportJournalEntries = demoReportData?.journalEntries ?? journalEntries;
  const reportFinanceAccounts = demoReportData?.financeAccounts ?? financeAccounts;
  const reportFinanceDues = demoReportData?.financeDues ?? financeDues;
  const reportFinanceMovements = demoReportData?.financeMovements ?? financeMovements;
  const postedEntries = reportJournalEntries.filter((entry): entry is PostedJournalEntry => entry.status === "Contabilizado");
  const allDates = [
    ...postedEntries.map((entry) => entry.date),
    ...reportFinanceMovements.map((movement) => movement.date),
    ...reportFinanceDues.flatMap((due) => [due.issueDate, due.dueDate]),
  ].filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
  const availableYears = Array.from(new Set(allDates.map((date) => date.slice(0, 4)))).sort((left, right) => right.localeCompare(left));
  let dateRange = getReportDateRange(period, customStart, customEnd, allDates);
  if (exercise !== "Todos") {
    dateRange = {
      start: dateRange.start < `${exercise}-01-01` ? `${exercise}-01-01` : dateRange.start,
      end: dateRange.end > `${exercise}-12-31` ? `${exercise}-12-31` : dateRange.end,
    };
  }
  const validRange = dateRange.start <= dateRange.end;
  const displayedStartDate = period === "Personalizado" ? customStart : dateRange.start;
  const displayedEndDate = period === "Personalizado" ? customEnd : dateRange.end;
  const isWithinRange = (date: string) => validRange && date >= dateRange.start && date <= dateRange.end;
  const periodEntries = postedEntries.filter((entry) => isWithinRange(entry.date));
  const openingEntries = postedEntries.filter((entry) => validRange && entry.date < dateRange.start);
  const entryById = new Map(reportJournalEntries.map((entry) => [entry.id, entry]));
  const accountByCode = new Map<string, { name: string }>([
    ...(demoReportData ? Array.from(demoReportData.accountNames, ([code, name]) => [code, { name }] as const) : []),
    ...journalAccounts.map((account) => [account.code, { name: account.name }] as const),
  ]);
  const accountTotals = new Map<string, { debit: number; credit: number; opening: number }>();
  const ensureAccountTotals = (code: string) => {
    const existing = accountTotals.get(code);
    if (existing) return existing;
    const created = { debit: 0, credit: 0, opening: 0 };
    accountTotals.set(code, created);
    return created;
  };
  openingEntries.forEach((entry) => entry.lines.forEach((line) => {
    ensureAccountTotals(line.accountCode).opening += line.debit - line.credit;
  }));
  periodEntries.forEach((entry) => entry.lines.forEach((line) => {
    const totals = ensureAccountTotals(line.accountCode);
    totals.debit += line.debit;
    totals.credit += line.credit;
  }));
  const accountRows = Array.from(accountTotals.entries()).map(([code, totals]) => ({
    code,
    name: accountByCode.get(code)?.name || "Conta sem designação",
    openingDebit: Math.max(totals.opening, 0),
    openingCredit: Math.max(-totals.opening, 0),
    debit: totals.debit,
    credit: totals.credit,
    closing: totals.opening + totals.debit - totals.credit,
  })).filter((row) => row.openingDebit || row.openingCredit || row.debit || row.credit).sort((left, right) => left.code.localeCompare(right.code, undefined, { numeric: true }));
  const totals = accountRows.reduce((result, row) => ({
    openingDebit: result.openingDebit + row.openingDebit,
    openingCredit: result.openingCredit + row.openingCredit,
    debit: result.debit + row.debit,
    credit: result.credit + row.credit,
    closingDebit: result.closingDebit + Math.max(row.closing, 0),
    closingCredit: result.closingCredit + Math.max(-row.closing, 0),
  }), { openingDebit: 0, openingCredit: 0, debit: 0, credit: 0, closingDebit: 0, closingCredit: 0 });
  const incomeRows = accountRows.filter((row) => row.code.startsWith("6") && (row.debit || row.credit)).map((row) => ({ ...row, amount: row.credit - row.debit }));
  const expenseRows = accountRows.filter((row) => row.code.startsWith("7") && (row.debit || row.credit)).map((row) => ({ ...row, amount: row.debit - row.credit }));
  const incomeTotal = incomeRows.reduce((sum, row) => sum + row.amount, 0);
  const expenseTotal = expenseRows.reduce((sum, row) => sum + row.amount, 0);
  const operatingResult = incomeTotal - expenseTotal;
  const categoryRows = [
    ...incomeRows.map((row) => ({ id: row.code, name: `${row.code} · ${row.name}`, kind: "Receita" as const, amount: row.amount })),
    ...expenseRows.map((row) => ({ id: row.code, name: `${row.code} · ${row.name}`, kind: "Despesa" as const, amount: row.amount })),
  ].sort((left, right) => right.amount - left.amount);
  const balanceRows = postedEntries.filter((entry) => validRange && entry.date <= dateRange.end).flatMap((entry) => entry.lines.map((line) => ({ code: line.accountCode, amount: line.debit - line.credit }))).reduce((map, row) => {
    map.set(row.code, (map.get(row.code) || 0) + row.amount);
    return map;
  }, new Map<string, number>());
  const balanceAccounts = Array.from(balanceRows.entries()).map(([code, net]) => ({
    code,
    name: accountByCode.get(code)?.name || "Conta sem designação",
    net,
  })).filter((account) => Math.abs(account.net) > 0.005);
  const assets = balanceAccounts.filter((account) => ["1", "2", "4"].includes(account.code.split(".")[0]) || (account.code.startsWith("3") && account.net > 0));
  const liabilities = balanceAccounts.filter((account) => account.code.startsWith("3") && account.net < 0);
  const equity = balanceAccounts.filter((account) => account.code.startsWith("5"));
  const balancePeriodEntries = postedEntries.filter((entry) => validRange && entry.date <= dateRange.end);
  const accumulatedIncome = balancePeriodEntries.flatMap((entry) => entry.lines).filter((line) => line.accountCode.startsWith("6")).reduce((sum, line) => sum + line.credit - line.debit, 0);
  const accumulatedExpense = balancePeriodEntries.flatMap((entry) => entry.lines).filter((line) => line.accountCode.startsWith("7")).reduce((sum, line) => sum + line.debit - line.credit, 0);
  const accumulatedResult = accumulatedIncome - accumulatedExpense;
  const equityWithResult = [...equity, ...(Math.abs(accumulatedResult) > 0.005 ? [{ code: "", name: "Resultado acumulado do exercício", net: -accumulatedResult }] : [])];
  const assetTotal = assets.reduce((sum, account) => sum + account.net, 0);
  const liabilityTotal = liabilities.reduce((sum, account) => sum + Math.abs(account.net), 0);
  const equityTotal = equityWithResult.reduce((sum, account) => sum - account.net, 0);
  const movementRows = reportFinanceMovements.filter((movement) => isWithinRange(movement.date));
  const cashFlowRows = movementRows.filter((movement) => movement.type !== "Transferência" && movement.type !== "Saldo inicial");
  const selectedAccountMovements = movementRows.filter((movement) => financeAccountFilter === "Todas" || movement.accountId === financeAccountFilter);
  const visibleCashFlow = cashFlowRows.filter((movement) => financeAccountFilter === "Todas" || movement.accountId === financeAccountFilter);
  const visibleCashIn = visibleCashFlow.filter((movement) => movement.direction === "Entrada").reduce((sum, movement) => sum + movement.amount, 0);
  const visibleCashOut = visibleCashFlow.filter((movement) => movement.direction === "Saída").reduce((sum, movement) => sum + movement.amount, 0);
  const openDues = reportFinanceDues.filter((due) =>
    due.status !== "Liquidado" &&
    due.amount > due.paidAmount &&
    (period === "Todo o período"
      ? exercise === "Todos" || due.dueDate.startsWith(exercise)
      : isWithinRange(due.dueDate)),
  );
  const receivables = openDues.filter((due) => due.direction === "A receber");
  const payables = openDues.filter((due) => due.direction === "A pagar");
  const outstanding = (due: FinanceDue) => Math.max(0, due.amount - due.paidAmount);
  const overdueDays = (due: FinanceDue) => Math.max(0, Math.floor((new Date(`${today}T12:00:00`).getTime() - new Date(`${due.dueDate}T12:00:00`).getTime()) / 86400000));
  const agingBuckets = [
    { name: "Não vencido", test: (days: number) => days === 0 },
    { name: "1–30 dias", test: (days: number) => days >= 1 && days <= 30 },
    { name: "31–60 dias", test: (days: number) => days >= 31 && days <= 60 },
    { name: "61–90 dias", test: (days: number) => days >= 61 && days <= 90 },
    { name: "Mais de 90 dias", test: (days: number) => days > 90 },
  ];
  const agingRows = agingBuckets.map((bucket) => ({
    ...bucket,
    count: openDues.filter((due) => bucket.test(overdueDays(due))).length,
    amount: openDues.filter((due) => bucket.test(overdueDays(due))).reduce((sum, due) => sum + outstanding(due), 0),
  }));
  const report = availableReports.find((item) => item.id === selectedReportId) || null;
  const visibleReports = availableReports.filter((item) =>
    (groupFilter === "Todos" || item.group === groupFilter) &&
    `${item.title} ${item.description} ${item.usage} ${item.group}`.toLocaleLowerCase("pt-AO").includes(search.toLocaleLowerCase("pt-AO")),
  );
  const reportPeriodLabel = validRange ? `${formatReportDate(dateRange.start)} – ${formatReportDate(dateRange.end)}` : "Sem dados neste período";
  const accountName = (code: string) => accountByCode.get(code)?.name || "Conta sem designação";
  const movementAccountName = (accountId: string) => reportFinanceAccounts.find((account) => account.id === accountId)?.name || "Conta financeira";
  const reportEntryLink = (entryId: string) => {
    const entry = entryById.get(entryId);
    return entry ? <button className="report-entry-link" type="button" onClick={() => setExpandedEntryId(expandedEntryId === entry.id ? null : entry.id)}>{entry.documentNumber}</button> : "—";
  };
  const dueTableRows = (dues: FinanceDue[]) => dues.map((due) => [
    due.internalNumber ?? "—",
    due.documentNumber,
    due.counterparty,
    formatReportDate(due.dueDate),
    currency(outstanding(due)),
    overdueDays(due) > 0 ? `${overdueDays(due)} dias em atraso` : due.status,
  ]);
  const movementTableRows = (movements: FinanceMovement[]) => movements.map((movement) => [
    formatReportDate(movement.date),
    movement.description,
    movementAccountName(movement.accountId),
    movement.type,
    movement.direction,
    `${movement.direction === "Entrada" ? "+" : "−"} ${currency(movement.amount)}`,
    movement.journalEntryId ? reportEntryLink(movement.journalEntryId) : movement.reference || "—",
  ]);
  const journalRows = periodEntries.flatMap((entry) => entry.lines.map((line) => [
    reportEntryLink(entry.id),
    formatReportDate(entry.date),
    entry.description,
    entry.journal,
    line.accountCode,
    accountName(line.accountCode),
    currency(line.debit),
    currency(line.credit),
  ]));
  const selectedEntry = expandedEntryId ? postedEntries.find((entry) => entry.id === expandedEntryId) : undefined;
  const selectedReportCategories = categoryRows.filter((row) => categoryFilter === "Todas" || row.id === categoryFilter);
  const categoryTypeTotal = (kind: "Receita" | "Despesa") => categoryRows.filter((row) => row.kind === kind).reduce((sum, row) => sum + row.amount, 0);
  const isBalanced = Math.abs(totals.debit - totals.credit) < 0.01;

  const exportCurrentReport = () => {
    if (!report) return;
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    if (report.id === "profit-loss") {
      headers = ["Tipo", "Código", "Conta", "Valor (AOA)"];
      rows = [
        ...incomeRows.map((row) => ["Receita", row.code, row.name, row.amount]),
        ...expenseRows.map((row) => ["Despesa", row.code, row.name, row.amount]),
        ["Resultado operacional", "", "", operatingResult],
      ];
    } else if (report.id === "trial-balance") {
      headers = ["Código", "Conta", "Saldo inicial débito", "Saldo inicial crédito", "Movimento débito", "Movimento crédito", "Saldo final débito", "Saldo final crédito"];
      rows = accountRows.map((row) => [row.code, row.name, row.openingDebit, row.openingCredit, row.debit, row.credit, Math.max(row.closing, 0), Math.max(-row.closing, 0)]);
    } else if (report.id === "balance-sheet") {
      headers = ["Grupo", "Código", "Conta", "Saldo (AOA)"];
      rows = [
        ...assets.map((row) => ["Ativo", row.code, row.name, row.net]),
        ...liabilities.map((row) => ["Passivo", row.code, row.name, Math.abs(row.net)]),
        ...equityWithResult.map((row) => ["Capital próprio", row.code, row.name, -row.net]),
      ];
    } else if (report.id === "general-journal") {
      headers = ["Documento", "Data", "Descrição", "Diário", "Código da conta", "Conta", "Débito", "Crédito"];
      rows = periodEntries.flatMap((entry) => entry.lines.map((line) => [entry.documentNumber, entry.date, entry.description, entry.journal, line.accountCode, accountName(line.accountCode), line.debit, line.credit]));
    } else if (report.id === "general-ledger") {
      headers = ["Documento", "Data", "Descrição", "Código da conta", "Conta", "Débito", "Crédito", "Saldo acumulado"];
      const openingByAccount = new Map<string, number>();
      openingEntries.forEach((entry) => entry.lines.filter((line) => ledgerAccountFilter === "Todas" || line.accountCode === ledgerAccountFilter).forEach((line) => {
        openingByAccount.set(line.accountCode, (openingByAccount.get(line.accountCode) || 0) + line.debit - line.credit);
      }));
      const runningByAccount = new Map(openingByAccount);
      rows = Array.from(openingByAccount.entries()).sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true })).filter(([, opening]) => Math.abs(opening) > 0.005).map(([code, opening]) => ["", dateRange.start, "Saldo de abertura", code, accountName(code), Math.max(opening, 0), Math.max(-opening, 0), opening]);
      rows.push(...periodEntries.flatMap((entry) => entry.lines.filter((line) => ledgerAccountFilter === "Todas" || line.accountCode === ledgerAccountFilter).map((line) => {
        const runningBalance = (runningByAccount.get(line.accountCode) || 0) + line.debit - line.credit;
        runningByAccount.set(line.accountCode, runningBalance);
        return [entry.documentNumber, entry.date, entry.description, line.accountCode, accountName(line.accountCode), line.debit, line.credit, runningBalance];
      })));
    } else if (report.id === "income-expense") {
      headers = ["Conta PGC", "Tipo", "Valor (AOA)", "Percentagem do tipo"];
      rows = selectedReportCategories.map((row) => [row.name, row.kind, row.amount, categoryTypeTotal(row.kind) ? row.amount / categoryTypeTotal(row.kind) * 100 : 0]);
    } else if (report.id === "cash-flow") {
      headers = ["Data", "Descrição", "Conta", "Tipo", "Direção", "Valor (AOA)", "Referência"];
      rows = visibleCashFlow.map((movement) => [movement.date, movement.description, movementAccountName(movement.accountId), movement.type, movement.direction, movement.amount, movement.reference]);
    } else if (report.id === "bank-statement") {
      headers = ["Data", "Descrição", "Conta", "Tipo", "Direção", "Valor (AOA)", "Referência"];
      rows = selectedAccountMovements.map((movement) => [movement.date, movement.description, movementAccountName(movement.accountId), movement.type, movement.direction, movement.amount, movement.reference]);
    } else if (report.id === "receivables" || report.id === "payables") {
      headers = ["Referência interna", "Documento de origem", "Entidade", "Vencimento", "Valor pendente (AOA)", "Estado"];
      rows = (report.id === "receivables" ? receivables : payables).map((due) => [due.internalNumber ?? "—", due.documentNumber, due.counterparty, due.dueDate, outstanding(due), overdueDays(due) > 0 ? `${overdueDays(due)} dias em atraso` : due.status]);
    } else {
      headers = ["Faixa de atraso", "Documentos", "Valor pendente (AOA)"];
      rows = agingRows.map((row) => [row.name, row.count, row.amount]);
    }
    downloadReportCsv(`kima-${report.id}-${today}.csv`, headers, rows);
  };

  const renderReportDetails = () => {
    if (!report) return null;
    if (report.id === "profit-loss") {
      return <div className="report-detail-grid"><section className="panel report-detail-panel"><div className="panel-heading"><div><h2>Proveitos por natureza · Classe 6</h2><p>Valores líquidos de estornos contabilizados no período.</p></div><strong className="income-amount">{currency(incomeTotal)}</strong></div><ReportTable headers={["Código", "Conta", "Saldo do período"]} rows={incomeRows.map((row) => [row.code, row.name, currency(row.amount)])} /></section><section className="panel report-detail-panel"><div className="panel-heading"><div><h2>Custos por natureza · Classe 7</h2><p>Valores reconhecidos nos lançamentos contabilizados.</p></div><strong className="expense-amount">{currency(expenseTotal)}</strong></div><ReportTable headers={["Código", "Conta", "Saldo do período"]} rows={expenseRows.map((row) => [row.code, row.name, currency(row.amount)])} /></section><section className="report-result-card"><span>Resultado operacional</span><strong>{currency(operatingResult)}</strong><small>Proveitos por natureza menos custos por natureza.</small></section><section className="report-result-card report-result-muted"><span>Resultado líquido</span><strong>—</strong><small>Não calculado: impostos e outros componentes ainda não estão modelados.</small></section></div>;
    }
    if (report.id === "trial-balance") {
      return <section className="panel report-detail-panel"><div className="report-validation-note"><span className={`report-validation-dot ${isBalanced ? "is-balanced" : "is-unbalanced"}`} /><div><strong>{isBalanced ? "Balancete equilibrado" : "Diferença entre débitos e créditos"}</strong><small>O relatório inclui apenas lançamentos contabilizados; rascunhos são excluídos.</small></div><b>{currencyExact(Math.abs(totals.debit - totals.credit))}</b></div><ReportTable headers={["Código", "Conta", "Saldo inicial débito", "Saldo inicial crédito", "Movimento débito", "Movimento crédito", "Saldo final débito", "Saldo final crédito"]} rows={[...accountRows.map((row) => [row.code, row.name, currency(row.openingDebit), currency(row.openingCredit), currency(row.debit), currency(row.credit), currency(Math.max(row.closing, 0)), currency(Math.max(-row.closing, 0))]), ["", "Totais", currency(totals.openingDebit), currency(totals.openingCredit), currency(totals.debit), currency(totals.credit), currency(totals.closingDebit), currency(totals.closingCredit)]]} /></section>;
    }
    if (report.id === "balance-sheet") {
      const balanceSection = (title: string, rows: { code: string; name: string; net: number }[], amount: (row: { code: string; name: string; net: number }) => number) => <section className="panel report-detail-panel"><div className="panel-heading"><div><h2>{title}</h2><p>Saldo acumulado até {formatReportDate(dateRange.end)}.</p></div><strong>{currency(rows.reduce((sum, row) => sum + amount(row), 0))}</strong></div><ReportTable headers={["Código", "Conta", "Saldo"]} rows={rows.map((row) => [row.code || "—", row.name, currency(amount(row))])} /></section>;
      return <div className="report-detail-grid">{balanceSection("Ativo", assets, (row) => row.net)}{balanceSection("Passivo", liabilities, (row) => Math.abs(row.net))}{balanceSection("Capital próprio", equityWithResult, (row) => -row.net)}<div className="report-balance-check"><span>Ativo − (Passivo + Capital próprio)</span><strong>{currency(assetTotal - liabilityTotal - equityTotal)}</strong><small>O resultado acumulado é incluído nos capitais próprios quando ainda não existe lançamento de encerramento.</small></div></div>;
    }
    if (report.id === "general-journal") {
      return <section className="panel report-detail-panel"><ReportTable headers={["Documento", "Data", "Descrição", "Diário", "Código", "Conta", "Débito", "Crédito"]} rows={journalRows} /></section>;
    }
    if (report.id === "general-ledger") {
      const ledgerLines = periodEntries.flatMap((entry) => entry.lines.filter((line) => ledgerAccountFilter === "Todas" || line.accountCode === ledgerAccountFilter).map((line) => ({ entry, line })));
      const openingByAccount = new Map<string, number>();
      openingEntries.forEach((entry) => entry.lines.filter((line) => ledgerAccountFilter === "Todas" || line.accountCode === ledgerAccountFilter).forEach((line) => {
        openingByAccount.set(line.accountCode, (openingByAccount.get(line.accountCode) || 0) + line.debit - line.credit);
      }));
      const runningByAccount = new Map(openingByAccount);
      const ledgerRows: React.ReactNode[][] = [];
      Array.from(openingByAccount.entries()).sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true })).forEach(([code, opening]) => {
        if (Math.abs(opening) > 0.005) ledgerRows.push(["", formatReportDate(dateRange.start), "Saldo de abertura", code, accountName(code), currency(Math.max(opening, 0)), currency(Math.max(-opening, 0)), currency(opening)]);
      });
      ledgerLines.forEach(({ entry, line }) => {
        const runningBalance = (runningByAccount.get(line.accountCode) || 0) + line.debit - line.credit;
        runningByAccount.set(line.accountCode, runningBalance);
        ledgerRows.push([reportEntryLink(entry.id), formatReportDate(entry.date), entry.description, line.accountCode, accountName(line.accountCode), currency(line.debit), currency(line.credit), currency(runningBalance)]);
      });
      return <section className="panel report-detail-panel"><div className="report-inline-filter"><label>Conta contabilística<SearchableSelect value={ledgerAccountFilter} onChange={setLedgerAccountFilter} ariaLabel="Conta contabilística" options={[{ value: "Todas", label: "Todas as contas" }, ...journalAccounts.map((account) => ({ value: account.code, label: `${account.code} · ${account.name}` }))]} /></label></div><ReportTable headers={["Documento", "Data", "Descrição", "Código", "Conta", "Débito", "Crédito", "Saldo acumulado"]} rows={ledgerRows} /></section>;
    }
    if (report.id === "income-expense") {
      return <section className="panel report-detail-panel"><div className="report-inline-filter"><label>Conta PGC<SearchableSelect value={categoryFilter} onChange={setCategoryFilter} ariaLabel="Conta PGC" options={[{ value: "Todas", label: "Todas as contas" }, ...categoryRows.map((row) => ({ value: row.id, label: row.name, keywords: row.kind }))]} /></label></div><ReportTable headers={["Conta PGC", "Tipo", "Lançamentos", "Total", "% do tipo"]} rows={selectedReportCategories.map((row) => {
        const matching = periodEntries.filter((entry) => entry.lines.some((line) => line.accountCode === row.id));
        const denominator = categoryTypeTotal(row.kind);
        return [row.name, row.kind, String(matching.length), currency(row.amount), `${denominator ? (row.amount / denominator * 100).toFixed(1) : "0,0"}%`];
      })} /></section>;
    }
    if (report.id === "cash-flow") {
      return <><div className="report-kpi-grid report-kpi-grid-compact"><div className="report-kpi-card"><span>Entradas</span><strong className="income-amount">{currency(visibleCashIn)}</strong></div><div className="report-kpi-card"><span>Saídas</span><strong className="expense-amount">{currency(visibleCashOut)}</strong></div><div className="report-kpi-card"><span>Fluxo líquido</span><strong>{currency(visibleCashIn - visibleCashOut)}</strong></div></div><section className="panel report-detail-panel"><div className="report-inline-filter"><label>Conta financeira<SearchableSelect value={financeAccountFilter} onChange={setFinanceAccountFilter} ariaLabel="Conta financeira" options={[{ value: "Todas", label: "Todas as contas" }, ...reportFinanceAccounts.map((account) => ({ value: account.id, label: account.name }))]} /></label></div><ReportTable headers={["Data", "Descrição", "Conta", "Tipo", "Direção", "Valor", "Documento / referência"]} rows={movementTableRows(visibleCashFlow)} /></section></>;
    }
    if (report.id === "bank-statement") {
      return <section className="panel report-detail-panel"><div className="report-inline-filter"><label>Conta financeira<SearchableSelect value={financeAccountFilter} onChange={setFinanceAccountFilter} ariaLabel="Conta financeira" options={[{ value: "Todas", label: "Todas as contas" }, ...reportFinanceAccounts.map((account) => ({ value: account.id, label: account.name }))]} /></label><span>{selectedAccountMovements.length} movimentos</span></div><ReportTable headers={["Data", "Descrição", "Conta", "Tipo", "Direção", "Valor", "Documento / referência"]} rows={movementTableRows(selectedAccountMovements)} /></section>;
    }
    if (report.id === "receivables" || report.id === "payables") {
      const dues = report.id === "receivables" ? receivables : payables;
      const total = dues.reduce((sum, due) => sum + outstanding(due), 0);
      return <><div className="report-kpi-grid report-kpi-grid-compact"><div className="report-kpi-card"><span>Documentos em aberto</span><strong>{dues.length}</strong></div><div className="report-kpi-card"><span>Valor pendente</span><strong>{currency(total)}</strong></div><div className="report-kpi-card"><span>Em atraso</span><strong>{currency(dues.filter((due) => overdueDays(due) > 0).reduce((sum, due) => sum + outstanding(due), 0))}</strong></div></div><section className="panel report-detail-panel"><ReportTable headers={["Referência interna", "Documento de origem", "Cliente / fornecedor", "Vencimento", "Valor pendente", "Estado"]} rows={dueTableRows(dues)} /></section></>;
    }
    return <><div className="report-kpi-grid report-kpi-grid-compact">{agingRows.map((row) => <div className="report-kpi-card" key={row.name}><span>{row.name} · {row.count} documento(s)</span><strong>{currency(row.amount)}</strong></div>)}</div><section className="panel report-detail-panel"><ReportTable headers={["Faixa de atraso", "Documentos", "Valor pendente"]} rows={agingRows.map((row) => [row.name, String(row.count), currency(row.amount)])} /></section></>;
  };

  return <div className="reports-page">
    {!report && <div className="report-fixed-head">
      <SectionTitle eyebrow="ANÁLISE E DESEMPENHO" title="Relatórios" description="Consulte indicadores, relatórios financeiros e mapas contabilísticos a partir dos dados demonstrativos." />
      <section className="reports-controls" aria-label="Filtros de relatórios">
      <div className="reports-filter-secondary">
        <div className="report-group-tabs" role="tablist" aria-label="Categorias de relatório">{reportGroupOptions.map((group) => <button className={groupFilter === group ? "active" : ""} type="button" role="tab" aria-selected={groupFilter === group} onClick={() => setGroupFilter(group)} key={group}>{group}</button>)}</div>
        <div className="report-library-toolbar">
          <label className="report-search"><Icon name="search" size={16} /><input type="search" placeholder="Pesquisar relatórios..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <div className="report-view-toggle" role="group" aria-label="Modo de apresentação">
            <button type="button" aria-label="Vista em lista" aria-pressed={reportView === "list"} className={reportView === "list" ? "active" : ""} onClick={() => setReportView("list")}>≡</button>
            <button type="button" aria-label="Vista em grelha" aria-pressed={reportView === "grid"} className={reportView === "grid" ? "active" : ""} onClick={() => setReportView("grid")}><Icon name="grid" size={14} /></button>
          </div>
        </div>
      </div>
      </section>
      <div className="report-library-heading"><div><h2>Biblioteca de relatórios</h2><p>Selecione um relatório para consultar os detalhes e exportar.</p></div><span>{visibleReports.length} disponíveis</span></div>
    </div>}

    {!report ? <>
      <div className="report-library-groups" aria-label="Relatórios por área">
        <div className={`report-library-grid ${reportView === "list" ? "is-list" : ""}`}>{visibleReports.map((item) => <button className="report-library-card" key={item.id} type="button" aria-label={`Abrir ${item.title}`} onClick={() => { onSelectReport(item.id); setExpandedEntryId(null); }}>
          <span className="report-library-card-top"><span className={`report-icon ${item.tone}`}><Icon name={item.icon} size={18} /></span><span className="report-library-group">{item.group}</span></span>
          <span className="report-library-card-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
          <span className="report-library-card-foot"><span>{item.usage}</span><b aria-hidden="true">→</b></span>
        </button>)}
          {visibleReports.length > 0 && groupFilter === "Todos" && !search && <div className="report-library-card report-library-custom" aria-label="Relatório personalizado">
            <span className="report-library-card-top"><span className="report-icon report-custom-icon"><Icon name="plus" size={18} /></span><span className="report-library-group">Personalizado</span></span>
            <span className="report-library-card-copy"><strong>Relatório personalizado</strong><small>Solicite um mapa adaptado às necessidades da sua empresa.</small></span>
            <span className="report-library-card-foot"><span>Criar seu modelo</span><b aria-hidden="true">→</b></span>
          </div>}
        </div>
        {visibleReports.length === 0 && <div className="panel report-empty-search">Nenhum relatório corresponde aos filtros.</div>}
      </div>
    </> : <div className="report-detail-scroll">
      <div className="report-detail-heading">
        <div><PageBackLink label="Voltar aos relatórios" onClick={() => { onSelectReport(null); setExpandedEntryId(null); }} /><span className="report-tag">{report.group}</span><h2>{report.title}</h2><p>{report.description}</p></div>
        <div className="report-actions"><button className="button button-outline" type="button" onClick={() => window.print()}><Icon name="receipt" size={16} /> Imprimir / PDF</button><button className="button button-primary" type="button" onClick={exportCurrentReport}><Icon name="download" size={16} /> Exportar Excel (CSV)</button></div>
      </div>
      <section className="reports-controls report-detail-controls" aria-label="Filtros do relatório">
        <div className="reports-filter-main">
          <label>Exercício<SearchableSelect value={exercise} onChange={setExercise} ariaLabel="Exercício" options={[{ value: "Todos", label: "Todos os exercícios" }, ...availableYears.map((year) => ({ value: year, label: year }))]} /></label>
          <ReportDateRangePicker startDate={displayedStartDate} endDate={displayedEndDate} onSelect={(start, end) => { setCustomStart(start); setCustomEnd(end); setPeriod("Personalizado"); }} />
          <div className="report-date-presets" role="group" aria-label="Atalhos de período">
            <button type="button" className={period === "Todo o período" ? "active" : ""} aria-pressed={period === "Todo o período"} onClick={() => setPeriod("Todo o período")}>Todo o período</button>
            <button type="button" className={period === "Este mês" ? "active" : ""} aria-pressed={period === "Este mês"} onClick={() => setPeriod("Este mês")}>Este mês</button>
            <button type="button" className={period === "Este ano" ? "active" : ""} aria-pressed={period === "Este ano"} onClick={() => setPeriod("Este ano")}>Este ano</button>
          </div>
          <span className="reports-range-label"><Icon name="calendar" size={15} /> {reportPeriodLabel}</span>
        </div>
        {!validRange && <p className="report-range-error">A data inicial deve ser anterior ou igual à data final, e o intervalo deve coincidir com o exercício escolhido.</p>}
      </section>
      <div className="report-document-meta"><span><strong>Exercício</strong> {exercise === "Todos" ? "Todos" : exercise}</span><span><strong>Período</strong> {reportPeriodLabel}</span></div>
      {renderReportDetails()}
      {selectedEntry && <section className="panel report-origin-entry"><div className="panel-heading"><div><h2>Detalhe do lançamento · {selectedEntry.documentNumber}</h2><p>{formatReportDate(selectedEntry.date)} · {selectedEntry.journal} · {selectedEntry.description}</p></div><button className="button button-outline button-small" type="button" onClick={() => setExpandedEntryId(null)}>Fechar</button></div><ReportTable headers={["Conta", "Designação", "Débito", "Crédito"]} rows={selectedEntry.lines.map((line) => [line.accountCode, accountName(line.accountCode), currency(line.debit), currency(line.credit)])} /></section>}
      <p className="report-data-note">Relatório demonstrativo. Os mapas contabilísticos consideram apenas lançamentos contabilizados; os movimentos de tesouraria são apresentados a partir do extrato financeiro associado.</p>
    </div>}
  </div>;
}

let cachedCompanyData: {
  userId: string;
  companyId: string;
  teamId?: string;
  journalEntries: JournalEntry[];
  diaries: AccountingJournal[];
  financeAccounts: FinanceAccount[];
  financeDues: FinanceDue[];
  financeMovements: FinanceMovement[];
  contacts: Contact[];
  journalAccounts: JournalAccount[];
  settings: AppSettings;
  accountants: TeamMember[];
} | null = null;

export default function Home({ routeSegments }: { routeSegments: string[] }) {
  const router = useRouter();
  const page = getAppPageFromSegments(routeSegments) ?? "Dashboard";
  const setPage = (nextPage: string) => {
    const route = getAppPageRoute(nextPage);
    if (route) router.push(route);
  };
  const accountingView = getAccountingViewFromSegments(routeSegments);
  const financeView = getFinanceViewFromSegments(routeSegments);
  const selectedReportId = getReportIdFromSegments(routeSegments);
  const selectedConfigurationId = getConfigurationIdFromSegments(routeSegments);
  const selectedContactIdentifier = getContactIdentifierFromSegments(routeSegments);
  const selectedContactTab = getContactTabFromSegments(routeSegments);
  const navigateToContact = useCallback((identifier: { kind: "id" | "name"; value: string }, tab: ContactProfileTab) => {
    router.push(getContactProfileRoute(identifier, tab));
  }, [router]);
  const closeContactProfile = useCallback(() => {
    router.push("/contactos");
  }, [router]);
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("Este mês");
  const cachedUser = getCachedSession();
  const matchingCache = cachedUser && cachedCompanyData?.userId === cachedUser.id ? cachedCompanyData : null;
  const [journalEntries, setJournalEntries] = useState(matchingCache ? matchingCache.journalEntries : [...initialJournalEntries, ...initialDueJournalEntries]);
  const [diaries, setDiaries] = useState(matchingCache ? matchingCache.diaries : initialJournals);
  const [financeAccounts, setFinanceAccounts] = useState(matchingCache ? matchingCache.financeAccounts : initialFinanceAccounts);
  const [financeDues, setFinanceDues] = useState(matchingCache ? matchingCache.financeDues : initialFinanceDues);
  const [financeMovements, setFinanceMovements] = useState(matchingCache ? matchingCache.financeMovements : initialFinanceMovements);
  const [contacts, setContacts] = useState(matchingCache ? matchingCache.contacts : initialContacts);
  const [journalAccounts, setJournalAccounts] = useState<JournalAccount[]>(matchingCache ? matchingCache.journalAccounts : initialJournalAccounts);
  const [accountants, setAccountants] = useState<TeamMember[]>(matchingCache ? matchingCache.accountants : []);
  const [accountantInviteLink, setAccountantInviteLink] = useState("");
  const [companyTeamId, setCompanyTeamId] = useState<string | undefined>(matchingCache?.teamId);
  const [settings, setSettings] = useState(matchingCache ? matchingCache.settings : initialSettings);
  const [sessionReady, setSessionReady] = useState(Boolean(matchingCache));
  const [authReady, setAuthReady] = useState(Boolean(cachedUser));
  const [authUser, setAuthUser] = useState<AppSession | null>(cachedUser);
  const [storageError, setStorageError] = useState("");
  const journalSequence = useRef(matchingCache ? getHighestSequence(matchingCache.journalEntries, "entry-") : initialJournalEntries.length + initialDueJournalEntries.length);
  const diarySequence = useRef(matchingCache ? getHighestSequence(matchingCache.diaries, "journal-custom-") : 0);
  const financeAccountSequence = useRef(matchingCache ? getHighestSequence(matchingCache.financeAccounts, "finance-account-") : 0);
  const financeMovementSequence = useRef(matchingCache ? getHighestSequence(matchingCache.financeMovements, "finance-movement-") : initialFinanceMovements.length);
  const contactSequence = useRef(matchingCache ? getHighestSequence(matchingCache.contacts, "contact-") : initialContacts.length);
  const companyIdRef = useRef<string | null>(matchingCache?.companyId ?? null);
  const teamIdRef = useRef<string | null>(matchingCache?.teamId ?? null);
  const syncedSnapshotRef = useRef<{
    settings: string;
    accounts: Map<string, string>;
    contacts: Map<string, string>;
    diaries: Map<string, string>;
    dues: Map<string, string>;
    movements: Map<string, string>;
    entries: Map<string, string>;
    ledgerAccounts: Map<string, string>;
  } | null>(
    matchingCache
      ? {
          settings: JSON.stringify(matchingCache.settings),
          accounts: new Map(matchingCache.financeAccounts.map((item) => [item.id, JSON.stringify(item)])),
          contacts: new Map(matchingCache.contacts.map((item) => [item.id, JSON.stringify(item)])),
          diaries: new Map(matchingCache.diaries.map((item) => [item.id, JSON.stringify(item)])),
          dues: new Map(matchingCache.financeDues.map((item) => [item.id, JSON.stringify(item)])),
          movements: new Map(matchingCache.financeMovements.map((item) => [item.id, JSON.stringify(item)])),
          entries: new Map(matchingCache.journalEntries.map((item) => [item.id, JSON.stringify(item)])),
          ledgerAccounts: new Map(matchingCache.journalAccounts.map((item) => [item.code, JSON.stringify(item)])),
        }
      : null,
  );
  const makeEntityId = (prefix: string, seq: number) => {
    const companyPrefix = companyIdRef.current ? `${companyIdRef.current.slice(0, 8)}-` : "";
    return `${companyPrefix}${prefix}${seq}`.slice(0, 36);
  };
  const appliedOperationIds = useRef(new Set<string>());
  const postingDateError = (date: string) => getPostingDateError(date, settings.accounting);
  const hasAppliedOperation = (operationId: string) => appliedOperationIds.current.has(operationId)
    || journalEntries.some((entry) => entry.operationId === operationId)
    || financeMovements.some((movement) => movement.operationId === operationId)
    || financeDues.some((due) => due.operationId === operationId);
  useEffect(() => {
    let active = true;
    getCurrentSession()
      .then((user) => {
        if (!active) return;
        if (!user) {
          router.replace("/login");
          return;
        }
        startTransition(() => {
          setAuthUser(user);
          setAuthReady(true);
        });
      })
      .catch((error) => {
        if (!active) return;
        console.error("Não foi possível restaurar a sessão no Appwrite.", error);
        router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);
  useEffect(() => {
    if (!authReady || !authUser) return;
    if (cachedCompanyData?.userId === authUser.id) return;
    let active = true;
    loadOrBootstrapCompany(authUser.id, {
      settings: {
        ...initialSettings,
        company: {
          ...initialSettings.company,
          email: authUser.email || initialSettings.company.email,
        },
      },
      financeAccounts: initialFinanceAccounts,
      diaries: initialJournals,
      contacts: [],
      financeDues: [],
      financeMovements: [],
      journalEntries: [],
      ledgerAccounts: initialJournalAccounts,
    })
      .then((snapshot) => {
        if (!active) return;
        const normalizedDues = ensureFinanceDueInternalNumbers(snapshot.financeDues);
        const normalizedSettings: AppSettings = {
          ...snapshot.settings,
          accounting: {
            ...snapshot.settings.accounting,
            closedPeriods: snapshot.settings.accounting.closedPeriods ?? initialSettings.accounting.closedPeriods,
          },
        };
        companyIdRef.current = snapshot.companyId;
        teamIdRef.current = snapshot.teamId ?? null;
        startTransition(() => setCompanyTeamId(snapshot.teamId));
        if (snapshot.teamId) {
          listCompanyTeamMembers(snapshot.teamId)
            .then((members) => {
              if (active) startTransition(() => setAccountants(members));
            })
            .catch((err) => console.error("Não foi possível carregar a equipa no Appwrite Teams.", err));
        }
        syncedSnapshotRef.current = {
          settings: JSON.stringify(normalizedSettings),
          accounts: new Map(snapshot.financeAccounts.map((item) => [item.id, JSON.stringify(item)])),
          contacts: new Map(snapshot.contacts.map((item) => [item.id, JSON.stringify(item)])),
          diaries: new Map(snapshot.diaries.map((item) => [item.id, JSON.stringify(item)])),
          dues: new Map(normalizedDues.map((item) => [item.id, JSON.stringify(item)])),
          movements: new Map(snapshot.financeMovements.map((item) => [item.id, JSON.stringify(item)])),
          entries: new Map(snapshot.journalEntries.map((item) => [item.id, JSON.stringify(item)])),
          ledgerAccounts: new Map(snapshot.ledgerAccounts.map((item) => [item.code, JSON.stringify(item)])),
        };
        appliedOperationIds.current.clear();
        snapshot.journalEntries.forEach((entry) => {
          if (entry.operationId) appliedOperationIds.current.add(entry.operationId);
        });
        snapshot.financeMovements.forEach((movement) => {
          if (movement.operationId) appliedOperationIds.current.add(movement.operationId);
        });
        normalizedDues.forEach((due) => {
          if (due.operationId) appliedOperationIds.current.add(due.operationId);
        });
        journalSequence.current = Math.max(0, getHighestSequence(snapshot.journalEntries, "entry-"));
        diarySequence.current = Math.max(0, getHighestSequence(snapshot.diaries, "journal-custom-"));
        financeAccountSequence.current = Math.max(0, getHighestSequence(snapshot.financeAccounts, "finance-account-"));
        financeMovementSequence.current = Math.max(0, getHighestSequence(snapshot.financeMovements, "finance-movement-"));
        contactSequence.current = Math.max(0, getHighestSequence(snapshot.contacts, "contact-"));

        startTransition(() => {
          setJournalEntries(snapshot.journalEntries);
          setDiaries(snapshot.diaries);
          setFinanceAccounts(snapshot.financeAccounts);
          setFinanceDues(normalizedDues);
          setFinanceMovements(snapshot.financeMovements);
          setContacts(snapshot.contacts);
          setJournalAccounts(snapshot.ledgerAccounts);
          setSettings(normalizedSettings);
          setStorageError("");
          setSessionReady(true);
        });
      })
      .catch((error) => {
        if (!active) return;
        console.error("Não foi possível carregar os dados da empresa no Appwrite.", error);
        startTransition(() => {
          setStorageError("Não foi possível carregar os dados do Appwrite. Verifique a ligação.");
          setSessionReady(true);
        });
      });
    return () => {
      active = false;
    };
  }, [authReady, authUser]);
  useEffect(() => {
    const companyId = companyIdRef.current;
    const synced = syncedSnapshotRef.current;
    if (!sessionReady || !authUser || !companyId || !synced) return;

    cachedCompanyData = {
      userId: authUser.id,
      companyId,
      teamId: companyTeamId,
      journalEntries,
      diaries,
      financeAccounts,
      financeDues,
      financeMovements,
      contacts,
      journalAccounts,
      settings,
      accountants,
    };

    const teamId = teamIdRef.current ?? undefined;
    const tasks: Promise<unknown>[] = [];

    const serializedSettings = JSON.stringify(settings);
    if (serializedSettings !== synced.settings) {
      synced.settings = serializedSettings;
      tasks.push(saveCompanySettings(companyId, settings));
    }

    const changedAccounts: FinanceAccount[] = [];
    for (const account of financeAccounts) {
      const serialized = JSON.stringify(account);
      if (synced.accounts.get(account.id) !== serialized) {
        synced.accounts.set(account.id, serialized);
        changedAccounts.push(account);
      }
    }

    for (const contact of contacts) {
      const serialized = JSON.stringify(contact);
      if (synced.contacts.get(contact.id) !== serialized) {
        synced.contacts.set(contact.id, serialized);
        tasks.push(upsertContact(companyId, authUser.id, contact, teamId));
      }
    }

    for (const diary of diaries) {
      const serialized = JSON.stringify(diary);
      if (synced.diaries.get(diary.id) !== serialized) {
        synced.diaries.set(diary.id, serialized);
        tasks.push(upsertJournal(companyId, authUser.id, diary, teamId));
      }
    }

    for (const ledgerAccount of journalAccounts) {
      const serialized = JSON.stringify(ledgerAccount);
      if (synced.ledgerAccounts.get(ledgerAccount.code) !== serialized) {
        synced.ledgerAccounts.set(ledgerAccount.code, serialized);
        tasks.push(upsertLedgerAccount(companyId, authUser.id, ledgerAccount, teamId));
      }
    }

    const changedDues: FinanceDue[] = [];
    for (const due of financeDues) {
      const serialized = JSON.stringify(due);
      if (synced.dues.get(due.id) !== serialized) {
        synced.dues.set(due.id, serialized);
        changedDues.push(due);
      }
    }

    const changedMovements: FinanceMovement[] = [];
    for (const movement of financeMovements) {
      const serialized = JSON.stringify(movement);
      if (synced.movements.get(movement.id) !== serialized) {
        synced.movements.set(movement.id, serialized);
        changedMovements.push(movement);
      }
    }

    const changedEntries: JournalEntry[] = [];
    for (const entry of journalEntries) {
      const serialized = JSON.stringify(entry);
      if (synced.entries.get(entry.id) !== serialized) {
        synced.entries.set(entry.id, serialized);
        changedEntries.push(entry);
      }
    }

    if (changedAccounts.length > 0 || changedDues.length > 0 || changedMovements.length > 0 || changedEntries.length > 0) {
      tasks.push(
        commitFinanceBatch(companyId, {
          accounts: changedAccounts,
          dues: changedDues,
          movements: changedMovements,
          journalEntries: changedEntries,
        }),
      );
    }

    if (tasks.length === 0) return;

    Promise.all(tasks)
      .then(() => {
        if (storageError) startTransition(() => setStorageError(""));
      })
      .catch((error) => {
        console.error("Não foi possível sincronizar alterações com o Appwrite.", error);
        const message = "Não foi possível guardar as alterações no Appwrite.";
        if (storageError !== message) startTransition(() => setStorageError(message));
      });
  }, [sessionReady, authUser, companyTeamId, accountants, journalEntries, diaries, financeAccounts, financeDues, financeMovements, contacts, journalAccounts, settings, storageError]);
  const saveLedgerAccount = (account: JournalAccount): string | null => {
    if (journalAccounts.some((item) => item.code === account.code)) {
      return `Já existe uma conta com o código ${account.code}.`;
    }
    setJournalAccounts((current) => [...current, account].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })));
    return null;
  };
  const toggleLedgerAccount = (code: string) => {
    setJournalAccounts((current) => current.map((item) => item.code === code ? { ...item, active: !item.active } : item));
  };
  const addAccountant = async (draft: DemoAccountantDraft): Promise<string | null> => {
    const name = draft.name.trim();
    const email = draft.email.trim().toLowerCase();
    if (!name) return "Indique o nome do contabilista.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Indique um e-mail válido.";
    const companyId = companyIdRef.current;
    if (!companyId || !authUser) return "Empresa ainda não carregada.";
    try {
      const teamId = await ensureCompanyTeam(companyId, settings.company.name, authUser.id, teamIdRef.current ?? undefined);
      teamIdRef.current = teamId;
      startTransition(() => setCompanyTeamId(teamId));
      const jwt = await getAppwriteJwt();
      const response = await fetch("/api/accountants/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ companyId, name, email }),
      });
      const data = await response.json() as { error?: string; link?: string };
      if (!response.ok) throw new Error(data.error || "Não foi possível criar o convite.");
      if (data.link) setAccountantInviteLink(data.link);
      const members = await listCompanyTeamMembers(teamId);
      startTransition(() => setAccountants(members));
      return null;
    } catch (error) {
      console.error("Erro ao convidar contabilista no Appwrite Teams.", error);
      return error instanceof Error ? error.message : "Não foi possível enviar o convite pelo Appwrite Teams.";
    }
  };
  const manageAccountant = async (email: string, action: "activate" | "disable"): Promise<string | null> => {
    const companyId = companyIdRef.current;
    if (!companyId) return "Empresa ainda não carregada.";
    try {
      const jwt = await getAppwriteJwt();
      const response = await fetch("/api/accountants/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ companyId, collaboratorId: email, action }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Não foi possível alterar o estado do contabilista.");
      setAccountants((current) => current.map((member) =>
        member.email.toLowerCase() === email.toLowerCase()
          ? { ...member, confirm: action === "activate" }
          : member,
      ));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Não foi possível alterar o estado do contabilista.";
    }
  };
  const removeAccountant = async (membershipId: string): Promise<string | null> => {
    const teamId = teamIdRef.current;
    if (!teamId) return "Equipa não encontrada.";
    try {
      const member = accountants.find((item) => item.id === membershipId);
      if (member && companyIdRef.current) {
        const jwt = await getAppwriteJwt();
        await fetch("/api/accountants/manage", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
          body: JSON.stringify({ companyId: companyIdRef.current, collaboratorId: member.email, action: "remove" }),
        });
      }
      await removeCompanyMember(teamId, membershipId);
      setAccountants((current) => current.filter((member) => member.id !== membershipId));
      return null;
    } catch (error) {
      console.error("Erro ao remover membro no Appwrite Teams.", error);
      return "Não foi possível remover o membro da equipa.";
    }
  };
  const saveContact = (draft: ContactDraft, contactId?: string, originalName?: string) => {
    const name = draft.name.trim();
    const normalizedName = normalizeContactName(name);
    const nif = draft.nif.trim();
    const normalizedNif = normalizeNif(nif);
    if (!name) return "Indique o nome do cliente ou fornecedor.";
    if (!normalizedNif) return "O NIF é obrigatório.";
    if (!draft.paymentTerms.trim()) return "Selecione as condições de pagamento.";
    if (draft.kind !== "Fornecedor" && !isValidThirdPartyAccount(draft.customerAccountCode, "Cliente")) return "Associe uma conta de cliente ativa e autorizada no PGC.";
    if (draft.kind !== "Cliente" && !isValidThirdPartyAccount(draft.supplierAccountCode, "Fornecedor")) return "Associe uma conta de fornecedor ativa e autorizada no PGC.";
    if (draft.creditLimit !== null && (!Number.isFinite(draft.creditLimit) || draft.creditLimit < 0)) return "O limite de crédito deve ser zero ou superior.";
    const registeredId = contactId?.startsWith("unregistered:") ? undefined : contactId;
    if (contacts.some((contact) => contact.id !== registeredId && normalizeContactName(contact.name) === normalizedName)) return "Já existe um contacto com este nome.";
    if (contacts.some((contact) => contact.id !== registeredId && normalizeNif(contact.nif) === normalizedNif)) return "Este NIF já está associado a outro contacto.";
    const existing = registeredId ? contacts.find((contact) => contact.id === registeredId) : undefined;
    const previousName = originalName || existing?.name || name;
    const hasReceivables = financeDues.some((due) => due.direction === "A receber" && ((existing && due.counterpartyId === existing.id) || (!due.counterpartyId && normalizeContactName(due.counterparty) === normalizeContactName(previousName))));
    const hasPayables = financeDues.some((due) => due.direction === "A pagar" && ((existing && due.counterpartyId === existing.id) || (!due.counterpartyId && normalizeContactName(due.counterparty) === normalizeContactName(previousName))));
    if (hasReceivables && draft.kind === "Fornecedor") return "Este contacto tem documentos de cliente. Mantenha-o como Cliente ou Ambos.";
    if (hasPayables && draft.kind === "Cliente") return "Este contacto tem documentos de fornecedor. Mantenha-o como Fornecedor ou Ambos.";
    const id = registeredId || makeEntityId("contact-", ++contactSequence.current);
    const nifHistory = existing
      ? normalizeNif(existing.nif) === normalizedNif ? existing.nifHistory ?? [] : [...(existing.nifHistory ?? []), existing.nif]
      : [];
    const savedContact: Contact = { ...draft, id, name, nif, nifHistory, active: existing?.active ?? true, createdAt: existing?.createdAt ?? getLocalDateString() };
    setContacts((current) => existing
      ? current.map((contact) => contact.id === id ? savedContact : contact)
      : [...current, savedContact]);
    setFinanceDues((current) => current.map((due) => {
      if (due.counterpartyId === id) return due;
      if (!due.counterpartyId && normalizeContactName(due.counterparty) === normalizeContactName(previousName)) return { ...due, counterpartyId: id };
      return due;
    }));
    return null;
  };
  const toggleContact = (contactId: string) => setContacts((current) => current.map((contact) => contact.id === contactId ? { ...contact, active: !contact.active } : contact));
  const getManualFinanceChanges = (entry: PostedJournalEntry, allowInactive = false) => {
    if (entry.lines.some((line) => line.accountCode === "3.1" || line.accountCode === "3.2")) {
      return "Registe documentos e liquidações de clientes/fornecedores em Financeiro para manter saldos e histórico sincronizados.";
    }
    const accountCodes = new Set(entry.lines
      .filter((line) => journalAccounts.find((account) => account.code === line.accountCode)?.classCode === "4")
      .map((line) => line.accountCode));
    if (accountCodes.size === 0) return { accountDeltas: [], movements: [] };

    const accountDeltas: { account: FinanceAccount; delta: number }[] = [];
    for (const accountCode of Array.from(accountCodes)) {
      const matches = financeAccounts.filter((account) => account.ledgerAccountCode === accountCode);
      if (matches.length !== 1) return `Associe exatamente uma conta financeira ativa ao código PGC ${accountCode} antes de contabilizar este movimento.`;
      const account = matches[0];
      if (!allowInactive && !account.active) return `A conta financeira ${account.name} está inativa. Reative-a antes de contabilizar o movimento.`;
      const delta = entry.lines
        .filter((line) => line.accountCode === accountCode)
        .reduce((total, line) => total + line.debit - line.credit, 0);
      if (delta !== 0) accountDeltas.push({ account, delta });
    }
    if (!allowInactive) {
      const insufficientAccount = accountDeltas.find((item) => item.account.balance + item.delta < -0.005);
      if (insufficientAccount) return `Saldo insuficiente em ${insufficientAccount.account.name} para este lançamento manual.`;
    }

    const totalDelta = accountDeltas.reduce((total, item) => total + item.delta, 0);
    const isTransfer = accountDeltas.length > 1
      && accountCodes.size === entry.lines.length
      && Math.abs(totalDelta) < 0.01;
    const counterpartyLines = entry.lines.filter((line) => !accountCodes.has(line.accountCode));
    const category = isTransfer
      ? "Transferência interna"
      : counterpartyLines.map((line) => {
        const account = journalAccounts.find((item) => item.code === line.accountCode);
        return account ? `${account.code} · ${account.name}` : line.accountCode;
      }).join(" · ") || "Lançamento manual";
    const isOpening = entry.description.toLocaleLowerCase("pt-AO").includes("abertura");
    const transferId = isTransfer ? `journal-transfer-${entry.id}` : undefined;
    const movements = accountDeltas.map(({ account, delta }) => ({
      id: `${entry.id}-finance-${account.id}`,
      transferId,
      accountId: account.id,
      date: entry.date,
      description: entry.description,
      type: isTransfer ? "Transferência" as const : isOpening ? "Saldo inicial" as const : delta > 0 ? "Recebimento" as const : "Pagamento" as const,
      direction: delta > 0 ? "Entrada" as const : "Saída" as const,
      amount: Math.abs(delta),
      category,
      reference: entry.sourceDocument || entry.reference || entry.documentNumber,
      journalEntryId: entry.id,
      reconciled: false,
    }));
    return { accountDeltas, movements };
  };
  const applyManualFinanceChanges = (changes: { accountDeltas: { account: FinanceAccount; delta: number }[]; movements: FinanceMovement[] }) => {
    setFinanceAccounts((current) => current.map((account) => {
      const change = changes.accountDeltas.find((item) => item.account.id === account.id);
      return change ? { ...account, balance: account.balance + change.delta } : account;
    }));
    if (changes.movements.length > 0) setFinanceMovements((current) => [...changes.movements, ...current]);
  };
  const saveJournalEntry = (entry: JournalEntryPayload, draftId?: string): string | null => {
    if (entry.status === "Contabilizado") {
      const dateError = postingDateError(entry.date);
      if (dateError) return dateError;
    }
    const journal = diaries.find((item) => item.id === entry.journalId);
    if (!journal) return "Selecione um diário contabilístico válido.";
    const id = draftId ?? makeEntityId("entry-", ++journalSequence.current);
    const entryNumber = getNextEntryNumber(journalEntries, journal, entry.date, draftId);
    const numberingPeriod = getNumberingPeriod(entry.date, journal);
    const documentNumber = formatJournalDocumentNumber(journal, entry.date, entryNumber);
    const savedEntry: JournalEntry = entry.status === "Rascunho"
      ? { ...entry, id, entryNumber, journalId: journal.id, journalCode: journal.code, journal: journal.name, numberingPeriod, documentNumber, lines: entry.lines.map((line, index) => ({ ...line, id: draftId ? line.id : `${id}-line-${index + 1}` })) }
      : { ...entry, id, entryNumber, journalId: journal.id, journalCode: journal.code, journal: journal.name, numberingPeriod, documentNumber, lines: entry.lines.map((line, index) => ({ ...line, id: draftId ? line.id : `${id}-line-${index + 1}` })) };
    const financeChanges = savedEntry.status === "Contabilizado"
      ? getManualFinanceChanges(savedEntry)
      : null;
    if (typeof financeChanges === "string") return financeChanges;
    if (draftId) {
      setJournalEntries((current) => current.map((item) => item.id === draftId && item.status === "Rascunho" ? savedEntry : item));
    } else {
      setJournalEntries((current) => [savedEntry, ...current]);
    }
    if (financeChanges) applyManualFinanceChanges(financeChanges);
    return null;
  };
  const saveDiary = (payload: AccountingJournalPayload, diaryId?: string) => {
    if (diaryId) {
      setDiaries((current) => current.map((journal) => journal.id === diaryId ? { ...payload, id: journal.id, isDefault: journal.isDefault } : journal));
      return;
    }
    const id = makeEntityId("journal-custom-", ++diarySequence.current);
    setDiaries((current) => [...current, { ...payload, id, isDefault: false }]);
  };
  const toggleDiary = (diaryId: string) => setDiaries((current) => current.map((journal) => journal.id === diaryId ? { ...journal, active: !journal.active } : journal));
  const postFinanceJournalEntry = (date: string, description: string, sourceDocument: string, reference: string, rawLines: { accountCode: string; debit: number; credit: number; counterparty?: string }[], operationId?: string) => {
    if (postingDateError(date)) return null;
    if (operationId) {
      const existing = journalEntries.find((entry): entry is PostedJournalEntry => entry.operationId === operationId && entry.status === "Contabilizado");
      if (existing) return existing;
    }
    const journal = diaries.find((item) => item.id === "journal-general" && item.active && item.automaticAllowed)
      ?? diaries.find((item) => item.active && item.automaticAllowed);
    if (!journal) return null;
    const debitTotal = rawLines.reduce((total, line) => total + line.debit, 0);
    const creditTotal = rawLines.reduce((total, line) => total + line.credit, 0);
    const validLines = rawLines.length >= 2 && rawLines.every((line) => {
      const account = journalAccounts.find((item) => item.code === line.accountCode);
      return account?.active && account.postingAllowed
        && Number.isFinite(line.debit) && Number.isFinite(line.credit)
        && line.debit >= 0 && line.credit >= 0
        && (line.debit === 0) !== (line.credit === 0);
    });
    if (!validLines || Math.round(debitTotal * 100) !== Math.round(creditTotal * 100) || debitTotal <= 0) return null;
    const id = makeEntityId("entry-", ++journalSequence.current);
    const entryNumber = getNextEntryNumber(journalEntries, journal, date);
    const entry: PostedJournalEntry = {
      id,
      entryNumber,
      date,
      description,
      journalId: journal.id,
      journalCode: journal.code,
      journal: journal.name,
      numberingPeriod: getNumberingPeriod(date, journal),
      documentNumber: formatJournalDocumentNumber(journal, date, entryNumber),
      sourceDocument,
      reference,
      attachmentName: "",
      financeOrigin: true,
      operationId,
      status: "Contabilizado",
      lines: rawLines.map((line, index) => ({ ...line, id: `${id}-line-${index + 1}` })),
    };
    if (operationId) appliedOperationIds.current.add(operationId);
    setJournalEntries((current) => [entry, ...current]);
    return entry;
  };
  const saveFinanceAccount = (account: FinanceAccountDraft, accountId?: string) => {
    if (financeAccounts.some((item) => item.id !== accountId && item.ledgerAccountCode === account.ledgerAccountCode)) {
      return `O código PGC ${account.ledgerAccountCode} já está associado a outra conta financeira.`;
    }
    const icon = account.kind === "Caixa" ? "AOA" : account.institution.trim().split(/\s+/).pop()?.toUpperCase().slice(0, 3) || "BAN";
    const detail = account.kind === "Caixa"
      ? "Numerário em caixa"
      : `${account.institution} · ${account.accountNumber ? `•••• ${account.accountNumber.slice(-4)}` : "Conta bancária"}`;
    if (accountId) {
      setFinanceAccounts((current) => current.map((item) => item.id === accountId
        ? { ...item, name: account.name, kind: account.kind, institution: account.institution, accountNumber: account.accountNumber, iban: account.iban, currency: account.currency, ledgerAccountCode: account.ledgerAccountCode, active: account.active, detail, icon }
        : item));
      return null;
    }
    const id = makeEntityId("finance-account-", ++financeAccountSequence.current);
    const tones = ["bank-purple", "bank-green", "bank-orange", "bank-blue"];
    let openingEntry: PostedJournalEntry | null = null;
    if (account.openingBalance > 0) {
      const dateError = postingDateError(account.openingDate);
      if (dateError) return dateError;
      const openingCounterAccount = journalAccounts.find((item) => item.code === account.openingCounterAccountCode && item.active && item.postingAllowed);
      if (!openingCounterAccount || ["4", "6", "7"].includes(openingCounterAccount.classCode)) return "Selecione uma conta de balanço válida para a contrapartida do saldo inicial.";
      openingEntry = postFinanceJournalEntry(account.openingDate, `Abertura de conta · ${account.name}`, "Saldo inicial", `Abertura de conta · ${account.name}`, [
        { accountCode: account.ledgerAccountCode, debit: account.openingBalance, credit: 0 },
        { accountCode: account.openingCounterAccountCode, debit: 0, credit: account.openingBalance },
      ]);
      if (!openingEntry) return "Não existe um diário ativo que permita criar o lançamento de abertura.";
    }
    const savedAccount: FinanceAccount = {
      id,
      name: account.name,
      detail,
      balance: account.openingBalance,
      icon,
      tone: tones[(financeAccountSequence.current - 1) % tones.length],
      kind: account.kind,
      institution: account.institution,
      accountNumber: account.accountNumber,
      iban: account.iban,
      currency: account.currency,
      ledgerAccountCode: account.ledgerAccountCode,
      active: account.active,
      openingDate: account.openingDate,
    };
    setFinanceAccounts((current) => [...current, savedAccount]);
    if (account.openingBalance > 0 && openingEntry) {
      setFinanceMovements((current) => [{
        id: makeEntityId("finance-movement-", ++financeMovementSequence.current),
        accountId: id,
        date: account.openingDate,
        description: "Saldo inicial da conta",
        type: "Saldo inicial",
        direction: "Entrada",
        amount: account.openingBalance,
        category: "Saldo inicial",
        reference: "Abertura de conta",
        journalEntryId: openingEntry.id,
        reconciled: false,
      }, ...current]);
    }
    return null;
  };
  const toggleFinanceAccount = (accountId: string) => setFinanceAccounts((current) => current.map((account) => account.id === accountId ? { ...account, active: !account.active } : account));
  const transferBetweenFinanceAccounts = (sourceId: string, destinationId: string, amount: number, description: string, date: string, operationId: string) => {
    if (hasAppliedOperation(operationId)) return null;
    const dateError = postingDateError(date);
    if (dateError) return dateError;
    const source = financeAccounts.find((account) => account.id === sourceId && account.active);
    const destination = financeAccounts.find((account) => account.id === destinationId && account.active);
    if (!source || !destination) return "Selecione duas contas financeiras ativas.";
    if (sourceId === destinationId) return "A conta de origem e destino devem ser diferentes.";
    if (amount <= 0) return "O valor da transferência deve ser superior a zero.";
    if (source.balance < amount) return `Saldo insuficiente em ${source.name}.`;
    const transferId = `finance-transfer-${++financeMovementSequence.current}`;
    const journalEntry = postFinanceJournalEntry(date, description, transferId, `Transferência entre ${source.name} e ${destination.name}`, [
      { accountCode: destination.ledgerAccountCode, debit: amount, credit: 0 },
      { accountCode: source.ledgerAccountCode, debit: 0, credit: amount },
    ], operationId);
    if (!journalEntry) return "Não existe um diário ativo para contabilizar a transferência.";
    setFinanceAccounts((current) => current.map((account) => account.id === sourceId
      ? { ...account, balance: account.balance - amount }
      : account.id === destinationId ? { ...account, balance: account.balance + amount } : account));
    setFinanceMovements((current) => [
      { id: `${transferId}-out`, transferId, accountId: sourceId, date, description: `${description} · Para ${destination.name}`, type: "Transferência", direction: "Saída", amount, category: "Transferência interna", reference: transferId, journalEntryId: journalEntry.id, reconciled: false, operationId },
      { id: `${transferId}-in`, transferId, accountId: destinationId, date, description: `${description} · De ${source.name}`, type: "Transferência", direction: "Entrada", amount, category: "Transferência interna", reference: transferId, journalEntryId: journalEntry.id, reconciled: false, operationId },
      ...current,
    ]);
    return null;
  };
  const settleFinanceDue = (dueId: string, accountId: string, amount: number, date: string, operationId: string) => {
    if (hasAppliedOperation(operationId)) return null;
    const dateError = postingDateError(date);
    if (dateError) return dateError;
    const due = financeDues.find((item) => item.id === dueId && item.status !== "Liquidado");
    const account = financeAccounts.find((item) => item.id === accountId && item.active);
    if (!due) return "Este documento já foi liquidado ou não está disponível.";
    if (!account) return "Selecione uma conta financeira ativa.";
    const remaining = due.amount - due.paidAmount;
    if (amount <= 0 || amount > remaining) return `O valor deve ser superior a zero e não pode exceder ${currencyExact(remaining)}.`;
    if (due.direction === "A pagar" && account.balance < amount) return `Saldo insuficiente em ${account.name} para pagar ${currency(amount)}.`;
    const isPayable = due.direction === "A pagar";
    const relationshipKind = isPayable ? "Fornecedor" : "Cliente";
    const linkedContact = contacts.find((contact) => contact.id === due.counterpartyId)
      ?? contacts.find((contact) => normalizeContactName(contact.name) === normalizeContactName(due.counterparty));
    const thirdPartyAccountCode = due.counterpartyAccountCode
      || (isPayable ? linkedContact?.supplierAccountCode : linkedContact?.customerAccountCode)
      || getThirdPartyAccountOptions(relationshipKind)[0]?.code
      || "";
    if (!isValidThirdPartyAccount(thirdPartyAccountCode, relationshipKind)) return `A conta de ${relationshipKind.toLocaleLowerCase("pt-AO")} associada está inativa ou inválida no PGC.`;
    const movementType = isPayable ? "Pagamento" : "Recebimento";
    const isFullSettlement = Math.round((due.paidAmount + amount) * 100) >= Math.round(due.amount * 100);
    const journalLines = isPayable
      ? [{ accountCode: thirdPartyAccountCode, debit: amount, credit: 0, counterparty: due.counterparty }, { accountCode: account.ledgerAccountCode, debit: 0, credit: amount }]
      : [{ accountCode: account.ledgerAccountCode, debit: amount, credit: 0 }, { accountCode: thirdPartyAccountCode, debit: 0, credit: amount, counterparty: due.counterparty }];
    const journalEntry = postFinanceJournalEntry(`${date}`, `${isFullSettlement ? "Liquidação" : "Liquidação parcial"} · ${due.documentNumber}`, due.documentNumber, `${movementType} · ${due.counterparty}`, journalLines, operationId);
    if (!journalEntry) return "Não existe um diário ativo para contabilizar esta liquidação.";
    setFinanceAccounts((current) => current.map((item) => item.id === accountId
      ? { ...item, balance: item.balance + (isPayable ? -amount : amount) }
      : item));
    setFinanceDues((current) => current.map((item) => {
      if (item.id !== dueId) return item;
      const paidAmount = Math.min(item.amount, item.paidAmount + amount);
      return { ...item, paidAmount, status: paidAmount >= item.amount ? "Liquidado" : "Parcialmente pago", settlementAccountId: accountId, settledAt: date };
    }));
    setFinanceMovements((current) => [{
      id: makeEntityId("finance-movement-", ++financeMovementSequence.current),
      accountId,
      dueId,
      date,
      description: `${movementType} · ${due.counterparty} · ${due.title}`,
      type: movementType,
      direction: isPayable ? "Saída" : "Entrada",
      amount,
      category: isPayable ? "Liquidação de fornecedor" : "Liquidação de cliente",
      reference: due.documentNumber,
      journalEntryId: journalEntry.id,
      reconciled: false,
      operationId,
    }, ...current]);
    return null;
  };
  const createFinanceDue = (draft: FinanceDueDraft, operationId: string) => {
    if (hasAppliedOperation(operationId)) return null;
    const dateError = postingDateError(draft.issueDate);
    if (dateError) return dateError;
    if (financeDues.some((due) => due.direction === draft.direction && due.documentNumber.trim().toLocaleLowerCase("pt-AO") === draft.documentNumber.trim().toLocaleLowerCase("pt-AO"))) return "Já existe um documento com esse número nesta secção.";
    const matchingContact = contacts.find((contact) => normalizeContactName(contact.name) === normalizeContactName(draft.counterparty));
    if (matchingContact && !matchingContact.active) return "Este contacto está inativo. Reative-o antes de registar um novo documento.";
    const requiredKind = draft.direction === "A receber" ? "Cliente" : "Fornecedor";
    if (matchingContact && matchingContact.kind !== "Ambos" && matchingContact.kind !== requiredKind) return `O contacto selecionado está registado apenas como ${matchingContact.kind.toLowerCase()}.`;
    const thirdPartyAccountCode = requiredKind === "Cliente"
      ? matchingContact?.customerAccountCode || getThirdPartyAccountOptions("Cliente")[0]?.code || ""
      : matchingContact?.supplierAccountCode || getThirdPartyAccountOptions("Fornecedor")[0]?.code || "";
    if (!isValidThirdPartyAccount(thirdPartyAccountCode, requiredKind)) return `Associe uma conta de ${requiredKind.toLocaleLowerCase("pt-AO")} ativa e válida no PGC.`;
    const counterAccount = journalAccounts.find((account) => account.code === draft.counterAccountCode && account.active && account.postingAllowed);
    if (!counterAccount) return "Selecione uma conta PGC ativa e válida.";
    const isReceivable = draft.direction === "A receber";
    if (isReceivable && counterAccount.classCode !== "6") return "A conta de contrapartida da receita deve pertencer à classe 6.";
    if (!isReceivable && counterAccount.classCode !== "2" && counterAccount.classCode !== "7") return "A conta de contrapartida da despesa deve pertencer à classe 2 ou 7.";
    const journalEntry = postFinanceJournalEntry(draft.issueDate, `${draft.documentNumber} · ${draft.title}`, draft.documentNumber, draft.counterparty, isReceivable
      ? [{ accountCode: thirdPartyAccountCode, debit: draft.amount, credit: 0, counterparty: draft.counterparty }, { accountCode: draft.counterAccountCode, debit: 0, credit: draft.amount }]
      : [{ accountCode: draft.counterAccountCode, debit: draft.amount, credit: 0 }, { accountCode: thirdPartyAccountCode, debit: 0, credit: draft.amount, counterparty: draft.counterparty }], operationId);
    if (!journalEntry) return "Não existe um diário ativo para reconhecer este documento.";
    setFinanceDues((current) => [{
      id: makeEntityId("finance-due-", ++financeMovementSequence.current),
      ...draft,
      internalNumber: getNextFinanceDueInternalNumber(financeDues, draft.direction, draft.issueDate),
      counterpartyId: matchingContact?.id,
      counterpartyAccountCode: thirdPartyAccountCode,
      journalEntryId: journalEntry.id,
      paidAmount: 0,
      status: "Pendente",
      operationId,
    }, ...current]);
    return null;
  };
  const registerDirectFinanceMovement = (accountId: string, direction: "Entrada" | "Saída", movement: { date: string; description: string; reference: string; amount: number; counterAccountCode: string }, operationId: string) => {
    if (hasAppliedOperation(operationId)) return null;
    const dateError = postingDateError(movement.date);
    if (dateError) return dateError;
    const account = financeAccounts.find((item) => item.id === accountId && item.active);
    const counterAccount = journalAccounts.find((item) => item.code === movement.counterAccountCode && item.active && item.postingAllowed);
    if (!account) return "Selecione uma conta financeira ativa.";
    if (!counterAccount || counterAccount.classCode === "3" || counterAccount.classCode === "4") return "Use a liquidação para clientes/fornecedores e a transferência para movimentos entre contas.";
    if (movement.amount <= 0) return "O valor do movimento deve ser superior a zero.";
    if (direction === "Saída" && account.balance < movement.amount) return `Saldo insuficiente em ${account.name}.`;
    const isInflow = direction === "Entrada";
    const journalEntry = postFinanceJournalEntry(movement.date, movement.description, movement.reference, movement.description, isInflow
      ? [{ accountCode: account.ledgerAccountCode, debit: movement.amount, credit: 0 }, { accountCode: counterAccount.code, debit: 0, credit: movement.amount }]
      : [{ accountCode: counterAccount.code, debit: movement.amount, credit: 0 }, { accountCode: account.ledgerAccountCode, debit: 0, credit: movement.amount }], operationId);
    if (!journalEntry) return "Não existe um diário ativo para contabilizar este movimento.";
    setFinanceAccounts((current) => current.map((item) => item.id === accountId
      ? { ...item, balance: item.balance + (isInflow ? movement.amount : -movement.amount) }
      : item));
    setFinanceMovements((current) => [{
      id: makeEntityId("finance-movement-", ++financeMovementSequence.current),
      accountId,
      date: movement.date,
      description: movement.description,
      type: isInflow ? "Recebimento" : "Pagamento",
      direction,
      amount: movement.amount,
      category: counterAccount.name,
      reference: movement.reference,
      journalEntryId: journalEntry.id,
      reconciled: false,
      operationId,
    }, ...current]);
    return null;
  };
  const reverseJournalEntry = (entryId: string): string | null => {
    const dateError = postingDateError(getLocalDateString());
    if (dateError) return dateError;
    const original = journalEntries.find((entry): entry is PostedJournalEntry => entry.id === entryId && entry.status === "Contabilizado" && !entry.financeOrigin && !entry.reversalOf && !entry.reversedBy);
    if (!original) return "Este lançamento não está disponível para estorno.";
    const journal = diaries.find((item) => item.id === original.journalId);
    if (!journal?.active || !journal.manualAllowed) return "Reative o diário antes de estornar este lançamento.";
    const id = makeEntityId("entry-", ++journalSequence.current);
    const date = getLocalDateString();
    const entryNumber = getNextEntryNumber(journalEntries, journal, date);
    const reversal: PostedJournalEntry = {
      id,
      entryNumber,
      date,
      journalId: journal.id,
      journalCode: journal.code,
      journal: journal.name,
      numberingPeriod: getNumberingPeriod(date, journal),
      documentNumber: formatJournalDocumentNumber(journal, date, entryNumber),
      description: `Estorno de ${original.documentNumber} · ${original.description}`,
      sourceDocument: original.sourceDocument,
      reference: `Estorno de ${original.documentNumber}`,
      attachmentName: "",
      status: "Contabilizado",
      reversalOf: original.id,
      lines: original.lines.map((line, index) => ({ ...line, id: `${id}-line-${index + 1}`, debit: line.credit, credit: line.debit })),
    };
    const financeChanges = getManualFinanceChanges(reversal, true);
    if (typeof financeChanges === "string") return financeChanges;
    setJournalEntries((current) => [reversal, ...current.map((entry) => entry.id === original.id ? { ...entry, reversedBy: id } : entry)]);
    applyManualFinanceChanges(financeChanges);
    return null;
  };
  const logout = async () => {
    try {
      cachedCompanyData = null;
      await signOutCurrentSession();
      router.replace("/login");
    } catch (error) {
      console.error("Não foi possível terminar a sessão.", error);
      setStorageError("Não foi possível terminar a sessão neste browser. Tente novamente.");
    }
  };
  if (!authReady || !authUser) {
    return (
      <main className="app-loading-shell" role="status" aria-label="A verificar sessão no Kima Finance">
        <aside className="skeleton-sidebar" aria-hidden="true">
          <div className="skeleton-shimmer skeleton-brand" />
          <div className="skeleton-shimmer skeleton-nav-item" />
          <div className="skeleton-shimmer skeleton-nav-item" />
          <div className="skeleton-shimmer skeleton-nav-item" />
          <div className="skeleton-shimmer skeleton-nav-item" />
          <div className="skeleton-shimmer skeleton-nav-item" />
        </aside>
        <section className="skeleton-main" aria-hidden="true">
          <div className="skeleton-shimmer skeleton-topbar" />
          <div className="skeleton-kpis">
            <div className="skeleton-shimmer skeleton-kpi-card" />
            <div className="skeleton-shimmer skeleton-kpi-card" />
            <div className="skeleton-shimmer skeleton-kpi-card" />
            <div className="skeleton-shimmer skeleton-kpi-card" />
          </div>
          <div className="skeleton-shimmer skeleton-panel" />
        </section>
      </main>
    );
  }
  return (
    <LedgerAccountsContext.Provider value={journalAccounts}>
    <div className={`app-shell${page === "Dashboard" || page === "Contabilidade" || page === "Financeiro" || page === "Relatórios" || page === "Clientes e fornecedores" || page === "Configurações" ? " dashboard-aurora" : ""}`}>
      <Sidebar active={page} companyName={settings.company.name} user={authUser} onLogout={logout} />
      <main className="main-area">
        <Header page={page} companyName={settings.company.name} query={query} user={authUser} journalEntries={journalEntries} movements={financeMovements} dues={financeDues} contacts={contacts} onQuery={setQuery} onNavigate={setPage} onLogout={logout} />
        <div className={`page-content${page === "Dashboard" || page === "Contabilidade" || page === "Financeiro" || page === "Relatórios" || page === "Clientes e fornecedores" || page === "Configurações" ? " dashboard-aurora" : ""}${page === "Contabilidade" ? " accounting-page-content" : ""}${page === "Relatórios" ? " reports-page-content" : ""}`}>
          {!sessionReady ? (
            <div className="skeleton-content-stage" role="status" aria-label="A carregar dados da empresa">
              <div className="skeleton-shimmer skeleton-hero" />
              <div className="skeleton-kpis">
                <div className="skeleton-shimmer skeleton-kpi-card" />
                <div className="skeleton-shimmer skeleton-kpi-card" />
                <div className="skeleton-shimmer skeleton-kpi-card" />
                <div className="skeleton-shimmer skeleton-kpi-card" />
              </div>
              <div className="skeleton-shimmer skeleton-panel" />
            </div>
          ) : (
            <div className="kima-page-stage" key={page}>
              {page === "Dashboard" && <Dashboard accounts={financeAccounts} dues={financeDues} movements={financeMovements} journalEntries={journalEntries} query={query} period={period} userName={authUser.name} onPeriod={setPeriod} onNavigate={setPage} />}
              {page === "Contabilidade" && <AccountingPage userId={authUser.id} teamId={companyTeamId} journalEntries={journalEntries} diaries={diaries} accounting={settings.accounting} view={accountingView} onViewChange={(view) => router.push(ACCOUNTING_VIEW_ROUTES[view])} onSaveJournal={saveJournalEntry} onReverseJournal={reverseJournalEntry} onSaveDiary={saveDiary} onToggleDiary={toggleDiary} />}
              {page === "Financeiro" && <FinancePage accounts={financeAccounts} dues={financeDues} movements={financeMovements} journalEntries={journalEntries} contacts={contacts} view={financeView} onViewChange={(view) => router.push(FINANCE_VIEW_ROUTES[view])} onAddAccount={(account) => saveFinanceAccount(account)} onEditAccount={(accountId, account) => saveFinanceAccount(account, accountId)} onToggleAccount={toggleFinanceAccount} onTransfer={transferBetweenFinanceAccounts} onSettleDue={settleFinanceDue} onCreateDue={createFinanceDue} onDirectMovement={registerDirectFinanceMovement} />}
              {page === "Clientes e fornecedores" && <ContactsPage contacts={contacts} dues={financeDues} movements={financeMovements} journalEntries={journalEntries} selectedIdentifier={selectedContactIdentifier} selectedTab={selectedContactTab} onNavigateContact={navigateToContact} onCloseContact={closeContactProfile} onSaveContact={saveContact} onToggleContact={toggleContact} onCreateDue={createFinanceDue} />}
              {page === "Relatórios" && <ReportsPage journalEntries={journalEntries} financeAccounts={financeAccounts} financeDues={financeDues} financeMovements={financeMovements} selectedReportId={selectedReportId} onSelectReport={(reportId) => router.push(reportId ? `/relatorios/${reportId}` : "/relatorios")} />}
              {page === "Configurações" && <SettingsPage settings={settings} diaries={diaries} financeAccounts={financeAccounts} accountants={accountants} accountantInviteLink={accountantInviteLink} selectedId={selectedConfigurationId} onSelectOption={(id) => router.push(id ? `/configuracoes/${id}` : "/configuracoes")} onSaveSettings={(nextSettings) => { setSettings(nextSettings); return null; }} onSaveDiary={saveDiary} onToggleDiary={toggleDiary} onSaveFinanceAccount={saveFinanceAccount} onToggleFinanceAccount={toggleFinanceAccount} onAddAccountant={addAccountant} onManageAccountant={manageAccountant} onRemoveAccountant={removeAccountant} onSaveLedgerAccount={saveLedgerAccount} onToggleLedgerAccount={toggleLedgerAccount} />}
            </div>
          )}
        </div>
        <footer className="app-footer"><span>© 2025 Kima Finance</span><span>{storageError ? <span className="footer-storage-error">{storageError}</span> : <>Feito para empresas angolanas <b>·</b> <span className="footer-status"><i /> Todos os sistemas operacionais</span></>}</span></footer>
      </main>
    </div>
    </LedgerAccountsContext.Provider>
  );
}
