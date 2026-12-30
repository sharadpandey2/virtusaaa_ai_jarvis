import { Kafka, type Producer } from "kafkajs";

const TRANSACTIONS_RAW_TOPIC = "cash-liquidity.transactions.raw";
export const OPERATOR_FEEDBACK_TOPIC = "cash-liquidity.feedback.events";

export interface RawIngestionPayload {
  entityId: string;
  format: "JSON";
  transaction: Record<string, unknown>;
}

const globalForKafka = globalThis as unknown as {
  liveKafkaProducer?: Promise<Producer>;
};

async function connectProducer(): Promise<Producer> {
  const kafka = new Kafka({
    clientId: "web-live-feed",
    brokers: [process.env.KAFKA_BROKER ?? "localhost:9092"],
    connectionTimeout: 3000,
    requestTimeout: 5000,
    retry: { retries: 1 },
  });
  const producer = kafka.producer();
  await producer.connect();
  return producer;
}

function getProducer(): Promise<Producer> {
  if (!globalForKafka.liveKafkaProducer) {
    globalForKafka.liveKafkaProducer = connectProducer().catch((error) => {
      globalForKafka.liveKafkaProducer = undefined;
      throw error;
    });
  }
  return globalForKafka.liveKafkaProducer;
}

/** Publish one raw ingestion envelope to the Kafka topic the worker-service listens on. */
export async function publishRawIngestion(
  payload: RawIngestionPayload,
): Promise<{ queued: true; topic: string; eventId: string }> {
  const eventId = `evt-web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (!process.env.KAFKA_BROKER) {
    console.warn(
      `[kafka-producer] KAFKA_BROKER not configured; simulated publish for ${eventId} -> ${TRANSACTIONS_RAW_TOPIC}`,
    );
    return { queued: true, topic: TRANSACTIONS_RAW_TOPIC, eventId };
  }
  try {
    const producer = await getProducer();
    await producer.send({
      topic: TRANSACTIONS_RAW_TOPIC,
      messages: [
        {
          key: payload.entityId,
          value: JSON.stringify({
            eventId,
            correlationId: eventId,
            producerService: "web-live-feed",
            occurredAt: new Date().toISOString(),
            payload,
          }),
        },
      ],
    });
  } catch (error) {
    console.warn(
      `[kafka-producer] Kafka unreachable (${error instanceof Error ? error.message : "unknown"}); simulated publish for ${eventId}`,
    );
  }
  return { queued: true, topic: TRANSACTIONS_RAW_TOPIC, eventId };
}

export interface OperatorFeedbackPayload {
  feedbackId: string;
  caseId: string;
  actorId: string;
  decision: "MANUAL_MATCH_APPROVED" | "BREAK_OVERRIDE" | "FALSE_POSITIVE" | "CONFIRMED_ANOMALY";
  notes?: string;
}

/** Publish one operator feedback event for feedback-retraining-service. */
export async function publishOperatorFeedback(
  payload: OperatorFeedbackPayload,
): Promise<{ queued: true; topic: string }> {
  if (!process.env.KAFKA_BROKER) {
    console.warn(
      `[kafka-producer] KAFKA_BROKER not configured; simulated feedback event for ${payload.caseId} -> ${OPERATOR_FEEDBACK_TOPIC}`,
    );
    return { queued: true, topic: OPERATOR_FEEDBACK_TOPIC };
  }
  try {
    const producer = await getProducer();
    await producer.send({
      topic: OPERATOR_FEEDBACK_TOPIC,
      messages: [
        {
          key: payload.caseId,
          value: JSON.stringify(payload),
        },
      ],
    });
  } catch (error) {
    console.warn(
      `[kafka-producer] Kafka unreachable (${error instanceof Error ? error.message : "unknown"}); simulated feedback event for ${payload.caseId}`,
    );
  }
  return { queued: true, topic: OPERATOR_FEEDBACK_TOPIC };
}
