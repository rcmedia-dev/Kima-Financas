export const APP_PAGE_ROUTES = {
  Dashboard: "/",
  Contabilidade: "/contabilidade",
  Financeiro: "/financeiro",
  Relatórios: "/relatorios",
  "Clientes e fornecedores": "/contactos",
  Configurações: "/configuracoes",
} as const;

export type AppPage = keyof typeof APP_PAGE_ROUTES;

export type AccountingView = "overview" | "daybook" | "accounts" | "review" | "journals" | "trial-balance";

export const ACCOUNTING_VIEW_ROUTES: Record<AccountingView, string> = {
  overview: "/contabilidade",
  daybook: "/contabilidade/diario",
  accounts: "/contabilidade/plano-de-contas",
  review: "/contabilidade/revisao",
  journals: "/contabilidade/diarios",
  "trial-balance": "/contabilidade/balancete",
};

export type FinanceView = "overview" | "accounts" | "receivable" | "payable";

export const FINANCE_VIEW_ROUTES: Record<FinanceView, string> = {
  overview: "/financeiro",
  accounts: "/financeiro/contas",
  receivable: "/financeiro/a-receber",
  payable: "/financeiro/a-pagar",
};

export type ContactProfileTab = "Resumo" | "Documentos" | "Movimentos" | "Dados" | "Contabilidade";

export const CONTACT_PROFILE_TAB_SEGMENTS: Record<ContactProfileTab, string> = {
  Resumo: "resumo",
  Documentos: "documentos",
  Movimentos: "movimentos",
  Dados: "dados",
  Contabilidade: "contabilidade",
};

export const REPORT_ROUTE_IDS = [
  "profit-loss",
  "cash-flow",
  "income-expense",
  "trial-balance",
  "balance-sheet",
  "general-journal",
  "general-ledger",
  "receivables",
  "payables",
  "aging",
  "bank-statement",
] as const;

export type ReportRouteId = typeof REPORT_ROUTE_IDS[number];

export const CONFIGURATION_ROUTE_IDS = [
  "empresa",
  "exercicios",
  "equipa-acessos",
  "plano-de-contas",
  "diarios",
  "contas-financeiras",
  "preferencias",
] as const;

export type ConfigurationRouteId = typeof CONFIGURATION_ROUTE_IDS[number];

const accountingViewBySegment: Record<string, AccountingView> = {
  diario: "daybook",
  "plano-de-contas": "accounts",
  revisao: "review",
  diarios: "journals",
  balancete: "trial-balance",
};

const financeViewBySegment: Record<string, FinanceView> = {
  "visao-geral": "overview",
  contas: "accounts",
  "a-receber": "receivable",
  "a-pagar": "payable",
};

const contactTabBySegment: Record<string, ContactProfileTab> = {
  resumo: "Resumo",
  documentos: "Documentos",
  movimentos: "Movimentos",
  dados: "Dados",
  contabilidade: "Contabilidade",
};

export function getAppPageFromSegments(segments: readonly string[]): AppPage | null {
  if (segments.length === 0 || (segments.length === 1 && segments[0] === "dashboard")) return "Dashboard";

  switch (segments[0]) {
    case "contabilidade":
      return "Contabilidade";
    case "financeiro":
      return "Financeiro";
    case "relatorios":
      return "Relatórios";
    case "contactos":
      return "Clientes e fornecedores";
    case "configuracoes":
      return "Configurações";
    default:
      return null;
  }
}

export function getAccountingViewFromSegments(segments: readonly string[]): AccountingView {
  const segment = segments[1];
  return segments[0] === "contabilidade" && segment && Object.prototype.hasOwnProperty.call(accountingViewBySegment, segment)
    ? accountingViewBySegment[segment]
    : "overview";
}

export function getFinanceViewFromSegments(segments: readonly string[]): FinanceView {
  const segment = segments[1];
  return segments[0] === "financeiro" && segment && Object.prototype.hasOwnProperty.call(financeViewBySegment, segment)
    ? financeViewBySegment[segment]
    : "overview";
}

export function getReportIdFromSegments(segments: readonly string[]): ReportRouteId | null {
  const id = segments[1];
  return segments[0] === "relatorios" && id ? REPORT_ROUTE_IDS.find((reportId) => reportId === id) ?? null : null;
}

export function getConfigurationIdFromSegments(segments: readonly string[]): ConfigurationRouteId | null {
  const id = segments[1];
  return segments[0] === "configuracoes" && id ? CONFIGURATION_ROUTE_IDS.find((configurationId) => configurationId === id) ?? null : null;
}

export function getContactIdentifierFromSegments(segments: readonly string[]): { kind: "id" | "name"; value: string } | null {
  if (segments[0] !== "contactos" || !segments[2]) return null;
  if (segments[1] === "id") return { kind: "id", value: segments[2] };
  if (segments[1] === "por-nome") return { kind: "name", value: segments[2] };
  return null;
}

export function getContactTabFromSegments(segments: readonly string[]): ContactProfileTab {
  return contactTabBySegment[segments[3] ?? ""] ?? "Resumo";
}

export function getAppPageRoute(page: string): string | null {
  return Object.entries(APP_PAGE_ROUTES).find(([label]) => label === page)?.[1] ?? null;
}

export function getContactProfileRoute(identifier: { kind: "id" | "name"; value: string }, tab: ContactProfileTab): string {
  const identifierPath = identifier.kind === "id" ? "id" : "por-nome";
  const basePath = `/contactos/${identifierPath}/${encodeURIComponent(identifier.value)}`;
  const tabSegment = CONTACT_PROFILE_TAB_SEGMENTS[tab];
  return tab === "Resumo" ? basePath : `${basePath}/${tabSegment}`;
}

export function isValidAppRouteSegments(segments: readonly string[]): boolean {
  if (segments.length === 0) return true;

  switch (segments[0]) {
    case "dashboard":
      return segments.length === 1;
    case "contabilidade":
      return segments.length === 1 || (segments.length === 2 && Boolean(segments[1]) && Object.prototype.hasOwnProperty.call(accountingViewBySegment, segments[1]));
    case "financeiro":
      return segments.length === 1 || (segments.length === 2 && Boolean(segments[1]) && Object.prototype.hasOwnProperty.call(financeViewBySegment, segments[1]));
    case "relatorios":
      return segments.length === 1 || (segments.length === 2 && getReportIdFromSegments(segments) !== null);
    case "contactos": {
      if (segments.length === 1) return true;
      const isContactRoute = segments[1] === "id" || segments[1] === "por-nome";
      const hasIdentifier = Boolean(segments[2]);
      const hasValidTab = segments.length === 3 || (segments.length === 4 && Boolean(segments[3]) && Object.prototype.hasOwnProperty.call(contactTabBySegment, segments[3]));
      return isContactRoute && hasIdentifier && hasValidTab;
    }
    case "configuracoes":
      return segments.length === 1 || (segments.length === 2 && getConfigurationIdFromSegments(segments) !== null);
    default:
      return false;
  }
}
