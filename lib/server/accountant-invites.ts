import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const INVITE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

export function getInviteLifetimeMs() {
  return INVITE_LIFETIME_MS;
}

function getInviteSecret() {
  const secret = (
    process.env.ACCOUNTANT_INVITE_HMAC_SECRET?.trim()
    || process.env.INVITE_HMAC_SECRET?.trim()
    || process.env.APPWRITE_API_KEY?.trim()
  );
  if (!secret) {
    throw new Error("INVITE_HMAC_SECRET ou APPWRITE_API_KEY deve estar definida em .env.local.");
  }
  return secret;
}

export function createAccountantInviteToken() {
  const random = randomBytes(32).toString("base64url");
  const signature = createHmac("sha256", getInviteSecret()).update(random).digest("base64url");
  return `${random}.${signature}`;
}

export function verifyAccountantInviteToken(token: string) {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;

  const expected = createHmac("sha256", getInviteSecret()).update(parts[0]).digest("base64url");
  const actual = Buffer.from(parts[1]);
  const expectedBuffer = Buffer.from(expected);
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

export function hashAccountantInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
