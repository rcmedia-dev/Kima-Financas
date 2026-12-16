import { Account, Client, Databases, Storage, Teams } from "appwrite";
import { assertAppwriteConfig } from "./config";

let cachedClient: Client | null = null;

export function getAppwriteBrowserClient(): Client {
  if (cachedClient) return cachedClient;
  const { endpoint, projectId } = assertAppwriteConfig();
  cachedClient = new Client().setEndpoint(endpoint).setProject(projectId);
  return cachedClient;
}

export function getAppwriteBrowserServices() {
  const client = getAppwriteBrowserClient();
  return {
    client,
    account: new Account(client),
    databases: new Databases(client),
    storage: new Storage(client),
    teams: new Teams(client),
  };
}
