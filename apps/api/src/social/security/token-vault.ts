import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
  timingSafeEqual,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;

export type EncryptedSecret = {
  version: 1;
  iv: string;
  ciphertext: string;
  tag: string;
};

function validateKey(key: Buffer): void {
  if (!Buffer.isBuffer(key) || key.length !== 32) {
    throw new Error(
      "Social token encryption key must be exactly 32 bytes (256 bits).",
    );
  }
}

export function encryptSocialSecret(
  plaintext: string,
  key: Buffer,
): EncryptedSecret {
  validateKey(key);
  if (typeof plaintext !== "string")
    throw new TypeError("Secret must be a string.");
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  return {
    version: 1,
    iv: iv.toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
  };
}

export function decryptSocialSecret(
  payload: EncryptedSecret,
  key: Buffer,
): string {
  validateKey(key);
  if (!payload || payload.version !== 1)
    throw new Error("Unsupported encrypted secret format.");
  const iv = Buffer.from(payload.iv, "base64url");
  const ciphertext = Buffer.from(payload.ciphertext, "base64url");
  const tag = Buffer.from(payload.tag, "base64url");
  if (iv.length !== IV_BYTES || tag.length !== 16)
    throw new Error("Invalid encrypted secret payload.");
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
}

/** OAuth state should be stored as this digest, not as the raw state token. */
export function hashOAuthState(state: string): string {
  if (typeof state !== "string" || state.length < 16)
    throw new Error("OAuth state must be a sufficiently random token.");
  return createHash("sha256").update(state, "utf8").digest("hex");
}

export function verifyOAuthState(state: string, storedDigest: string): boolean {
  try {
    const actual = Buffer.from(hashOAuthState(state), "hex");
    const expected = Buffer.from(storedDigest, "hex");
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  } catch {
    return false;
  }
}
