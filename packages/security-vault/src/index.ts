import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

export interface EncryptedEnvelope {
  iv: string;
  authTag: string;
  ciphertext: string;
}

function deriveKey(masterKey: string): Buffer {
  if (masterKey.length === 0) {
    throw new Error("Master key must not be empty");
  }
  return createHash("sha256").update(masterKey, "utf8").digest();
}

export function encryptSecret(
  plaintext: string,
  masterKey: string,
): EncryptedEnvelope {
  const key = deriveKey(masterKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

export function decryptSecret(
  envelope: EncryptedEnvelope,
  masterKey: string,
): string {
  const key = deriveKey(masterKey);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(envelope.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function computeAuditChainHash(
  payload: unknown,
  previousHash = "GENESIS",
): string {
  const serialized =
    typeof payload === "string" ? payload : JSON.stringify(payload);
  return createHash("sha256")
    .update(`${previousHash}:${serialized}`, "utf8")
    .digest("hex");
}
