import { AppwriteException, ID } from "appwrite";
import { getAppwriteBrowserServices } from "./client";

export type AppSession = {
  id: string;
  name: string;
  email: string;
};

function mapAuthError(error: unknown, fallback: string): Error {
  if (error instanceof AppwriteException) {
    if (error.code === 401) {
      return new Error("E-mail ou palavra-passe incorretos.");
    }
    if (error.code === 409) {
      return new Error("Já existe uma conta com este e-mail.");
    }
    if (error.code === 429) {
      return new Error("Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.");
    }
    if (error.code === 400) {
      return new Error("Verifique os dados introduzidos (o e-mail deve ser válido e a palavra-passe ter pelo menos 8 caracteres).");
    }
    if (error.message) {
      return new Error(error.message);
    }
  }
  return error instanceof Error ? error : new Error(fallback);
}

let cachedJwt: { token: string; expiresAt: number } | null = null;
let cachedSession: AppSession | null = null;

const LOCAL_INVITE_SESSION_KEY = "kima.accountant-session-expires";

export function markLocalInviteSessionValidForSevenDays(): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LOCAL_INVITE_SESSION_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000));
  }
}

export function getCachedSession(): AppSession | null {
  return cachedSession;
}

export async function getCurrentSession(): Promise<AppSession | null> {
  const { account } = getAppwriteBrowserServices();
  try {
    if (typeof window !== "undefined") {
      const expiresAt = Number(window.localStorage.getItem(LOCAL_INVITE_SESSION_KEY) || "0");
      if (expiresAt > 0 && Date.now() >= expiresAt) {
        window.localStorage.removeItem(LOCAL_INVITE_SESSION_KEY);
        await account.deleteSession({ sessionId: "current" }).catch(() => undefined);
        cachedSession = null;
        return null;
      }
    }
    const user = await account.get();
    const session: AppSession = {
      id: user.$id,
      name: user.name?.trim() || user.email,
      email: user.email,
    };
    cachedSession = session;
    return session;
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      cachedSession = null;
      return null;
    }
    throw mapAuthError(error, "Não foi possível verificar a sessão no Appwrite.");
  }
}

export async function createAccountAndSignIn(name: string, email: string, password: string): Promise<AppSession> {
  const { account } = getAppwriteBrowserServices();
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const created = await account.create({
      userId: ID.unique(),
      email: normalizedEmail,
      password,
      name: normalizedName,
    });
    await account.createEmailPasswordSession({
      email: normalizedEmail,
      password,
    });
    const session: AppSession = {
      id: created.$id,
      name: created.name?.trim() || normalizedName,
      email: created.email || normalizedEmail,
    };
    cachedSession = session;
    return session;
  } catch (error) {
    throw mapAuthError(error, "Não foi possível criar a conta no Appwrite.");
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AppSession> {
  const { account } = getAppwriteBrowserServices();
  const normalizedEmail = email.trim().toLowerCase();

  try {
    await account.createEmailPasswordSession({
      email: normalizedEmail,
      password,
    });
    const user = await account.get();
    const session: AppSession = {
      id: user.$id,
      name: user.name?.trim() || user.email,
      email: user.email,
    };
    cachedSession = session;
    return session;
  } catch (error) {
    throw mapAuthError(error, "Não foi possível iniciar sessão no Appwrite.");
  }
}

export async function signOutCurrentSession(): Promise<void> {
  cachedJwt = null;
  cachedSession = null;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_INVITE_SESSION_KEY);
  }
  const { account } = getAppwriteBrowserServices();
  try {
    await account.deleteSession({ sessionId: "current" });
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      return;
    }
    throw mapAuthError(error, "Não foi possível terminar a sessão.");
  }
}

export async function requestPasswordRecovery(email: string): Promise<void> {
  const { account } = getAppwriteBrowserServices();
  const normalizedEmail = email.trim().toLowerCase();
  const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/reset-password` : "http://localhost:3000/reset-password";
  try {
    await account.createRecovery({
      email: normalizedEmail,
      url: redirectUrl,
    });
  } catch (error) {
    throw mapAuthError(error, "Não foi possível enviar o e-mail de recuperação.");
  }
}

export async function confirmPasswordRecovery(userId: string, secret: string, password: string): Promise<void> {
  const { account } = getAppwriteBrowserServices();
  try {
    await account.updateRecovery({
      userId,
      secret,
      password,
    });
  } catch (error) {
    throw mapAuthError(error, "Não foi possível redefinir a palavra-passe.");
  }
}

export async function getAppwriteJwt(): Promise<string> {
  if (cachedJwt && Date.now() < cachedJwt.expiresAt) {
    return cachedJwt.token;
  }
  const { account } = getAppwriteBrowserServices();
  const { jwt } = await account.createJWT();
  cachedJwt = {
    token: jwt,
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  return jwt;
}
