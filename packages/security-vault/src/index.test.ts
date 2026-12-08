import { describe, expect, it } from "vitest";
import { computeAuditChainHash, decryptSecret, encryptSecret } from "./index.js";

describe("security-vault", () => {
  it("encrypts and decrypts payloads with AES-256-GCM", () => {
    const envelope = encryptSecret("swift-bic-secret", "test-master-key-32bytes");
    expect(envelope.ciphertext).not.toContain("swift-bic-secret");
    expect(decryptSecret(envelope, "test-master-key-32bytes")).toBe(
      "swift-bic-secret",
    );
  });

  it("produces deterministic SHA-256 audit chain hashes", () => {
    const h1 = computeAuditChainHash({ action: "APPROVE", amount: 5000 });
    const h2 = computeAuditChainHash({ action: "APPROVE", amount: 5000 });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
