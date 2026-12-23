import { z } from "zod";

export const KAFKA_TOPICS = {
  TRANSACTIONS_RAW: "cash-liquidity.transactions.raw",
  TRANSACTIONS_NORMALIZED: "cash-liquidity.transactions.normalized",
  MATCHING_RESULTS: "cash-liquidity.matching.results",
  ML_ANOMALY_SCORED: "cash-liquidity.ml.anomaly-scored",
  ML_LIQUIDITY_FORECAST: "cash-liquidity.ml.liquidity-forecast",
  GRAPH_CORRELATION_ALERTS: "cash-liquidity.graph.correlation-alerts",
  ALERT_CASES_CREATED: "cash-liquidity.alerts.cases-created",
  AUDIT_EVENTS: "cash-liquidity.audit.events",
  OPERATOR_FEEDBACK: "cash-liquidity.feedback.events",
  REALTIME_NOTIFICATIONS: "cash-liquidity.notifications.events",
} as const;

export const CanonicalTransactionSchema = z.object({
  transactionId: z.string().min(1),
  entityId: z.string().min(1),
  accountId: z.string().min(1),
  amount: z.number().nonnegative(),
  currency: z.string().length(3),
  direction: z.enum(["CREDIT", "DEBIT"]),
  valueDate: z.string().min(1),
  counterparty: z.string().optional(),
  sourceFormat: z.enum(["ISO20022_CAMT053", "ISO20022_PACS008", "SWIFT_MT940", "FIX", "FPML", "ERP_TMS", "JSON"]),
});

export type CanonicalTransaction = z.infer<typeof CanonicalTransactionSchema>;

export const KafkaEventEnvelopeSchema = <T extends z.ZodTypeAny>(payloadSchema: T) =>
  z.object({
    eventId: z.string().min(1),
    correlationId: z.string().min(1),
    producerService: z.string().min(1),
    occurredAt: z.string().min(1),
    payload: payloadSchema,
  });

export const AnomalyScoredEventSchema = z.object({
  entityId: z.string().min(1),
  transactionId: z.string().min(1),
  isAnomaly: z.boolean(),
  normalizedRisk: z.number().min(0).max(1),
  reasonCodes: z.array(z.string()),
});

export type AnomalyScoredEvent = z.infer<typeof AnomalyScoredEventSchema>;

export const AuditLogEventSchema = z.object({
  actorId: z.string().min(1),
  action: z.string().min(1),
  resourceType: z.string().min(1),
  resourceId: z.string().min(1),
  payloadHash: z.string().min(1),
  previousHash: z.string().optional(),
});

export type AuditLogEvent = z.infer<typeof AuditLogEventSchema>;

export const OperatorFeedbackEventSchema = z.object({
  feedbackId: z.string().min(1),
  caseId: z.string().min(1),
  actorId: z.string().min(1),
  decision: z.enum(["MANUAL_MATCH_APPROVED", "BREAK_OVERRIDE", "FALSE_POSITIVE", "CONFIRMED_ANOMALY"]),
  notes: z.string().optional(),
  adjustedThreshold: z.number().min(0).max(1).optional(),
});

export type OperatorFeedbackEvent = z.infer<typeof OperatorFeedbackEventSchema>;
