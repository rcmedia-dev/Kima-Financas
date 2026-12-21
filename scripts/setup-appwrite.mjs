import fs from "node:fs";
import path from "node:path";
import { Client, Databases, Permission, Role, Storage } from "node-appwrite";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "kima_finance";
const bucketId = process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ATTACHMENTS || "attachments";

if (!endpoint || !projectId || !apiKey) {
  console.error("Faltam variáveis em .env.local: NEXT_PUBLIC_APPWRITE_ENDPOINT, NEXT_PUBLIC_APPWRITE_PROJECT_ID e APPWRITE_API_KEY.");
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);
const storage = new Storage(client);

async function ensureDatabase() {
  try {
    await databases.get({ databaseId });
    console.log(`✓ Banco de dados '${databaseId}' já existe.`);
  } catch (err) {
    if (err?.code !== 404) throw err;
    await databases.create({ databaseId, name: "Kima Finance" });
    console.log(`+ Banco de dados '${databaseId}' criado.`);
  }
}

async function ensureCollection(collectionId, name, serverOnly = false) {
  const permissions = serverOnly ? [] : [Permission.create(Role.users())];
  try {
    await databases.getCollection({ databaseId, collectionId });
    await databases.updateCollection({
      databaseId,
      collectionId,
      name,
      permissions,
      documentSecurity: true,
      enabled: true,
    });
    console.log(`✓ Coleção '${collectionId}' atualizada (${serverOnly ? "acesso apenas servidor" : "permissão create para utilizadores autenticados"}).`);
  } catch (err) {
    if (err?.code !== 404) throw err;
    await databases.createCollection({
      databaseId,
      collectionId,
      name,
      permissions,
      documentSecurity: true,
      enabled: true,
    });
    console.log(`+ Coleção '${collectionId}' criada.`);
  }
}

async function waitForAttributes(collectionId, keys) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    const { attributes } = await databases.listAttributes({ databaseId, collectionId });
    const byKey = new Map(attributes.map((a) => [a.key, a.status]));
    const pending = keys.filter((k) => byKey.get(k) !== "available");
    if (pending.length === 0) return;
    const failed = keys.filter((k) => byKey.get(k) === "failed");
    if (failed.length > 0) {
      throw new Error(`Atributos falharam em '${collectionId}': ${failed.join(", ")}`);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Timeout à espera dos atributos de '${collectionId}'.`);
}

async function ensureAttributes(collectionId, defs) {
  const { attributes } = await databases.listAttributes({ databaseId, collectionId });
  const existing = new Set(attributes.map((a) => a.key));

  for (const def of defs) {
    if (existing.has(def.key)) continue;
    if (def.type === "string") {
      await databases.createStringAttribute({
        databaseId,
        collectionId,
        key: def.key,
        size: def.size ?? 255,
        required: def.required ?? false,
        xdefault: def.default ?? null,
        array: def.array ?? false,
      });
    } else if (def.type === "text") {
      await databases.createTextAttribute({
        databaseId,
        collectionId,
        key: def.key,
        required: def.required ?? false,
        xdefault: def.default ?? null,
        array: def.array ?? false,
      });
    } else if (def.type === "float") {
      await databases.createFloatAttribute({
        databaseId,
        collectionId,
        key: def.key,
        required: def.required ?? false,
        xdefault: def.default ?? null,
      });
    } else if (def.type === "integer") {
      await databases.createIntegerAttribute({
        databaseId,
        collectionId,
        key: def.key,
        required: def.required ?? false,
        xdefault: def.default ?? null,
      });
    } else if (def.type === "boolean") {
      await databases.createBooleanAttribute({
        databaseId,
        collectionId,
        key: def.key,
        required: def.required ?? false,
        xdefault: def.default ?? null,
      });
    }
    console.log(`  + atributo ${collectionId}.${def.key}`);
  }

  await waitForAttributes(collectionId, defs.map((d) => d.key));
}

async function ensureIndexes(collectionId, indexDefs) {
  const { indexes } = await databases.listIndexes({ databaseId, collectionId });
  const existing = new Set(indexes.map((i) => i.key));

  for (const idx of indexDefs) {
    if (existing.has(idx.key)) continue;
    await databases.createIndex({
      databaseId,
      collectionId,
      key: idx.key,
      type: idx.type ?? "key",
      attributes: idx.attributes,
    });
    console.log(`  + índice ${collectionId}.${idx.key}`);
  }
}

async function ensureBucket() {
  const permissions = [Permission.create(Role.users())];
  const options = {
    bucketId,
    name: "Anexos Kima Finance",
    permissions,
    fileSecurity: true,
    enabled: true,
    maximumFileSize: 10 * 1024 * 1024,
    allowedFileExtensions: ["pdf", "png", "jpg", "jpeg", "webp", "csv", "xlsx"],
  };
  try {
    await storage.getBucket({ bucketId });
    await storage.updateBucket(options);
    console.log(`✓ Bucket '${bucketId}' atualizado (permissão create para utilizadores autenticados).`);
  } catch (err) {
    if (err?.code !== 404) throw err;
    await storage.createBucket(options);
    console.log(`+ Bucket '${bucketId}' criado.`);
  }
}

const schema = [
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_COMPANIES || "companies",
    name: "Empresas",
    attributes: [
      { key: "ownerUserId", type: "string", size: 64, required: true },
      { key: "teamId", type: "string", size: 64, required: false },
      { key: "name", type: "string", size: 160, required: true },
      { key: "nif", type: "string", size: 40, required: false },
      { key: "phone", type: "string", size: 40, required: false },
      { key: "email", type: "string", size: 120, required: false },
      { key: "address", type: "string", size: 255, required: false },
      { key: "province", type: "string", size: 80, required: false },
      { key: "country", type: "string", size: 80, required: false },
      { key: "settingsJson", type: "text", required: true },
    ],
    indexes: [{ key: "by_owner", attributes: ["ownerUserId"] }],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_FINANCE_ACCOUNTS || "finance_accounts",
    name: "Contas Financeiras",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "name", type: "string", size: 120, required: true },
      { key: "detail", type: "string", size: 255, required: false },
      { key: "balance", type: "float", required: true },
      { key: "icon", type: "string", size: 40, required: false },
      { key: "tone", type: "string", size: 40, required: false },
      { key: "kind", type: "string", size: 20, required: true },
      { key: "institution", type: "string", size: 120, required: false },
      { key: "accountNumber", type: "string", size: 80, required: false },
      { key: "iban", type: "string", size: 64, required: false },
      { key: "currency", type: "string", size: 10, required: true },
      { key: "ledgerAccountCode", type: "string", size: 32, required: true },
      { key: "active", type: "boolean", required: true },
      { key: "openingDate", type: "string", size: 20, required: true },
    ],
    indexes: [{ key: "by_company", attributes: ["companyId"] }],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_CONTACTS || "contacts",
    name: "Clientes e Fornecedores",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "name", type: "string", size: 160, required: true },
      { key: "kind", type: "string", size: 20, required: true },
      { key: "entityType", type: "string", size: 20, required: true },
      { key: "nif", type: "string", size: 40, required: false },
      { key: "email", type: "string", size: 120, required: false },
      { key: "phone", type: "string", size: 40, required: false },
      { key: "contactPerson", type: "string", size: 120, required: false },
      { key: "address", type: "string", size: 255, required: false },
      { key: "city", type: "string", size: 80, required: false },
      { key: "province", type: "string", size: 80, required: false },
      { key: "country", type: "string", size: 80, required: false },
      { key: "paymentTerms", type: "string", size: 80, required: false },
      { key: "creditLimit", type: "float", required: false },
      { key: "notes", type: "string", size: 2000, required: false },
      { key: "customerAccountCode", type: "string", size: 32, required: false },
      { key: "supplierAccountCode", type: "string", size: 32, required: false },
      { key: "nifHistory", type: "string", size: 40, required: false, array: true },
      { key: "active", type: "boolean", required: true },
      { key: "createdAt", type: "string", size: 30, required: true },
    ],
    indexes: [{ key: "by_company", attributes: ["companyId"] }],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_JOURNALS || "journals",
    name: "Diários Contabilísticos",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "code", type: "string", size: 24, required: true },
      { key: "name", type: "string", size: 120, required: true },
      { key: "description", type: "string", size: 255, required: false },
      { key: "type", type: "string", size: 30, required: true },
      { key: "defaultAccountCode", type: "string", size: 32, required: false },
      { key: "documentPrefix", type: "string", size: 24, required: false },
      { key: "numberingFrequency", type: "string", size: 20, required: true },
      { key: "active", type: "boolean", required: true },
      { key: "manualAllowed", type: "boolean", required: true },
      { key: "automaticAllowed", type: "boolean", required: true },
      { key: "isDefault", type: "boolean", required: true },
    ],
    indexes: [{ key: "by_company", attributes: ["companyId"] }],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_FINANCE_DUES || "finance_dues",
    name: "Contas a Pagar e Receber",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "internalNumber", type: "string", size: 40, required: false },
      { key: "title", type: "string", size: 255, required: true },
      { key: "documentNumber", type: "string", size: 80, required: true },
      { key: "counterparty", type: "string", size: 160, required: true },
      { key: "counterpartyId", type: "string", size: 64, required: false },
      { key: "counterpartyAccountCode", type: "string", size: 32, required: false },
      { key: "issueDate", type: "string", size: 20, required: true },
      { key: "dueDate", type: "string", size: 20, required: true },
      { key: "amount", type: "float", required: true },
      { key: "paidAmount", type: "float", required: true },
      { key: "direction", type: "string", size: 20, required: true },
      { key: "status", type: "string", size: 30, required: true },
      { key: "counterAccountCode", type: "string", size: 32, required: true },
      { key: "journalEntryId", type: "string", size: 64, required: false },
      { key: "settlementAccountId", type: "string", size: 64, required: false },
      { key: "settledAt", type: "string", size: 20, required: false },
      { key: "operationId", type: "string", size: 80, required: false },
    ],
    indexes: [
      { key: "by_company_dueDate", attributes: ["companyId", "dueDate"] },
      { key: "by_company_operation", attributes: ["companyId", "operationId"] },
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_FINANCE_MOVEMENTS || "finance_movements",
    name: "Movimentos Financeiros",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "accountId", type: "string", size: 64, required: true },
      { key: "date", type: "string", size: 20, required: true },
      { key: "description", type: "string", size: 255, required: true },
      { key: "type", type: "string", size: 30, required: true },
      { key: "direction", type: "string", size: 20, required: true },
      { key: "amount", type: "float", required: true },
      { key: "transferId", type: "string", size: 64, required: false },
      { key: "dueId", type: "string", size: 64, required: false },
      { key: "category", type: "string", size: 80, required: false },
      { key: "reference", type: "string", size: 80, required: false },
      { key: "journalEntryId", type: "string", size: 64, required: false },
      { key: "reconciled", type: "boolean", required: true },
      { key: "operationId", type: "string", size: 80, required: false },
    ],
    indexes: [
      { key: "by_company_date", attributes: ["companyId", "date"] },
      { key: "by_company_operation", attributes: ["companyId", "operationId"] },
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_JOURNAL_ENTRIES || "journal_entries",
    name: "Lançamentos Contabilísticos",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "entryNumber", type: "integer", required: true },
      { key: "date", type: "string", size: 20, required: true },
      { key: "description", type: "string", size: 255, required: true },
      { key: "journalId", type: "string", size: 64, required: true },
      { key: "journalCode", type: "string", size: 24, required: true },
      { key: "journal", type: "string", size: 120, required: true },
      { key: "numberingPeriod", type: "string", size: 20, required: true },
      { key: "documentNumber", type: "string", size: 64, required: true },
      { key: "sourceDocument", type: "string", size: 80, required: false },
      { key: "reference", type: "string", size: 80, required: false },
      { key: "attachmentName", type: "string", size: 255, required: false },
      { key: "attachmentFileId", type: "string", size: 64, required: false },
      { key: "financeOrigin", type: "boolean", required: false },
      { key: "reversalOf", type: "string", size: 64, required: false },
      { key: "reversedBy", type: "string", size: 64, required: false },
      { key: "operationId", type: "string", size: 80, required: false },
      { key: "status", type: "string", size: 20, required: true },
      { key: "linesJson", type: "text", required: true },
    ],
    indexes: [
      { key: "by_company_date", attributes: ["companyId", "date"] },
      { key: "by_company_operation", attributes: ["companyId", "operationId"] },
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_LEDGER_ACCOUNTS || "ledger_accounts",
    name: "Plano de Contas PGC",
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "code", type: "string", size: 32, required: true },
      { key: "name", type: "string", size: 160, required: true },
      { key: "classCode", type: "string", size: 8, required: true },
      { key: "nature", type: "string", size: 20, required: true },
      { key: "detail", type: "string", size: 255, required: false },
      { key: "keywords", type: "string", size: 64, required: false, array: true },
      { key: "active", type: "boolean", required: true },
      { key: "postingAllowed", type: "boolean", required: true },
    ],
    indexes: [{ key: "by_company", attributes: ["companyId"] }],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ACCOUNTANT_INVITES || "accountant_invites",
    name: "Convites de Contabilista",
    serverOnly: true,
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "collaboratorId", type: "string", size: 64, required: false },
      { key: "name", type: "string", size: 160, required: true },
      { key: "email", type: "string", size: 160, required: true },
      { key: "role", type: "string", size: 32, required: true },
      { key: "tokenHash", type: "string", size: 128, required: true },
      { key: "status", type: "string", size: 24, required: true },
      { key: "expiresAt", type: "string", size: 40, required: true },
      { key: "createdByUserId", type: "string", size: 64, required: true },
      { key: "createdByName", type: "string", size: 160, required: false },
      { key: "createdAt", type: "string", size: 40, required: true },
      { key: "acceptedAt", type: "string", size: 40, required: false },
      { key: "revokedAt", type: "string", size: 40, required: false },
    ],
    indexes: [
      { key: "by_token_hash", attributes: ["tokenHash"] },
      { key: "by_company_email", attributes: ["companyId", "email"] },
      { key: "by_company", attributes: ["companyId"] },
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_COLLABORATORS || "company_collaborators",
    name: "Colaboradores da Empresa",
    serverOnly: true,
    attributes: [
      { key: "companyId", type: "string", size: 64, required: true },
      { key: "name", type: "string", size: 160, required: true },
      { key: "email", type: "string", size: 160, required: true },
      { key: "role", type: "string", size: 32, required: true },
      { key: "permissionsJson", type: "text", required: true },
      { key: "passwordHash", type: "string", size: 255, required: false },
      { key: "status", type: "string", size: 24, required: true },
      { key: "invitedByUserId", type: "string", size: 64, required: true },
      { key: "invitedAt", type: "string", size: 40, required: true },
      { key: "activatedAt", type: "string", size: 40, required: false },
      { key: "disabledAt", type: "string", size: 40, required: false },
      { key: "removedAt", type: "string", size: 40, required: false },
      { key: "removedByUserId", type: "string", size: 64, required: false },
      { key: "lastInviteId", type: "string", size: 64, required: false },
      { key: "lastLoginAt", type: "string", size: 40, required: false },
    ],
    indexes: [
      { key: "by_company", attributes: ["companyId"] },
      { key: "by_company_email", attributes: ["companyId", "email"] },
      { key: "by_email", attributes: ["email"] },
    ],
  },
];

async function main() {
  console.log("A configurar schema do Kima Finance no Appwrite...");
  await ensureDatabase();
  for (const col of schema) {
    await ensureCollection(col.id, col.name, Boolean(col.serverOnly));
    await ensureAttributes(col.id, col.attributes);
    await ensureIndexes(col.id, col.indexes);
  }
  await ensureBucket();
  console.log("✓ Schema do Appwrite pronto!");
}

main().catch((err) => {
  console.error("Erro ao configurar o Appwrite:", err);
  process.exit(1);
});
