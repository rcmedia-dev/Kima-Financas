import { Account, Client, Databases, Storage, Teams, Users } from "node-appwrite";
import { assertAppwriteConfig } from "./config";

export function createAppwriteAdminClient() {
  const { endpoint, projectId } = assertAppwriteConfig();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("APPWRITE_API_KEY não está definida em .env.local.");
  }

  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  return {
    client,
    databases: new Databases(client),
    storage: new Storage(client),
    teams: new Teams(client),
    users: new Users(client),
  };
}

export function createAppwriteSessionClient(sessionSecret: string) {
  const { endpoint, projectId } = assertAppwriteConfig();
  if (!sessionSecret) {
    throw new Error("Sessão Appwrite ausente.");
  }

  const client = new Client().setEndpoint(endpoint).setProject(projectId).setSession(sessionSecret);
  return {
    client,
    account: new Account(client),
    databases: new Databases(client),
    storage: new Storage(client),
    teams: new Teams(client),
  };
}

export async function verifyAppwriteJwt(jwt: string) {
  const { endpoint, projectId } = assertAppwriteConfig();
  if (!jwt) {
    throw new Error("Token de autenticação ausente.");
  }

  const client = new Client().setEndpoint(endpoint).setProject(projectId).setJWT(jwt);
  const account = new Account(client);
  return account.get();
}
