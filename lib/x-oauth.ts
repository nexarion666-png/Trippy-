import { createCipheriv, createHash, randomBytes } from "node:crypto";

export const X_STATE_COOKIE = "trippy_x_state";
export const X_VERIFIER_COOKIE = "trippy_x_verifier";

export function isXOAuthConfigured() {
  return Boolean(process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET && process.env.X_REDIRECT_URI);
}

export function createPkcePair() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function encryptProviderToken(token: string) {
  const rawKey = process.env.X_TOKEN_ENCRYPTION_KEY;
  if (!rawKey) throw new Error("X_TOKEN_ENCRYPTION_KEY is not configured.");
  const key = Buffer.from(rawKey, "base64");
  if (key.length !== 32) throw new Error("X_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString("base64url")).join(".");
}
