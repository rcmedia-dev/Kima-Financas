export const appwriteConfig = {
  endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "",
  projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "",
  databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? "kima_finance",
  collections: {
    companies: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_COMPANIES ?? "companies",
    financeAccounts: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_FINANCE_ACCOUNTS ?? "finance_accounts",
    contacts: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_CONTACTS ?? "contacts",
    journals: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_JOURNALS ?? "journals",
    financeDues: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_FINANCE_DUES ?? "finance_dues",
    financeMovements: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_FINANCE_MOVEMENTS ?? "finance_movements",
    journalEntries: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_JOURNAL_ENTRIES ?? "journal_entries",
    ledgerAccounts: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_LEDGER_ACCOUNTS ?? "ledger_accounts",
    accountantInvites: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ACCOUNTANT_INVITES ?? "accountant_invites",
    collaborators: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_COLLABORATORS ?? "company_collaborators",
  },
  buckets: {
    attachments: process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ATTACHMENTS ?? "attachments",
  },
} as const;

export function isAppwriteConfigured(): boolean {
  return Boolean(appwriteConfig.endpoint.trim() && appwriteConfig.projectId.trim());
}

export function assertAppwriteConfig() {
  if (!isAppwriteConfigured()) {
    throw new Error(
      "Appwrite não está configurado. Defina NEXT_PUBLIC_APPWRITE_ENDPOINT e NEXT_PUBLIC_APPWRITE_PROJECT_ID em .env.local.",
    );
  }
  return appwriteConfig;
}
