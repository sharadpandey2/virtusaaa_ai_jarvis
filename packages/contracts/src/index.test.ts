import { describe, expect, it } from "vitest";
import {
  CanonicalTransactionSchema,
  KAFKA_TOPICS,
  KafkaEventEnvelopeSchema,
} from "./index.js";

describe("kafka-contracts", () => {
  it("validates a canonical transaction envelope", () => {
    const schema = KafkaEventEnvelopeSchema(CanonicalTransactionSchema);
    const parsed = schema.parse({
      eventId: "evt-1",
      correlationId: "corr-1",
      producerService: "ingestion",
      occurredAt: "2026-12-04T12:00:00Z",
      payload: {
        transactionId: "tx-100",
        entityId: "ent-1",
        accountId: "acct-1",
        amount: 12500.5,
        currency: "USD",
        direction: "CREDIT",
        valueDate: "2026-12-04",
        sourceFormat: "ISO20022_CAMT053",
      },
    });
    expect(parsed.payload.currency).toBe("USD");
    expect(KAFKA_TOPICS.TRANSACTIONS_NORMALIZED).toBe(
      "cash-liquidity.transactions.normalized",
    );
  });
});
