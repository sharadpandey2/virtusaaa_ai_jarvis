import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { KAFKA_TOPICS } from "@Cash-Liquidity/contracts";
import { listRecentAlertCases } from "@Cash-Liquidity/db";
import { Kafka, type Producer } from "kafkajs";

export interface IngestPayload {
  entityId: string;
  format: "ISO20022_CAMT053" | "SWIFT_MT940" | "JSON";
  rawContent?: string;
  transaction?: Record<string, unknown>;
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private producer: Producer | null = null;
  private producerReady = false;

  private async getProducer(): Promise<Producer> {
    if (!this.producer) {
      const kafka = new Kafka({
        clientId: "api-gateway",
        brokers: [process.env.KAFKA_BROKER ?? "localhost:9092"],
      });
      this.producer = kafka.producer();
    }
    if (!this.producerReady) {
      await this.producer.connect();
      this.producerReady = true;
    }
    return this.producer;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.producer && this.producerReady) {
      await this.producer.disconnect();
      this.producerReady = false;
    }
  }

  getHello(): string {
    return "OK";
  }

  async publishRawIngestion(body: IngestPayload): Promise<{ queued: true; topic: string; eventId: string }> {
    const eventId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const producer = await this.getProducer();
    await producer.send({
      topic: KAFKA_TOPICS.TRANSACTIONS_RAW,
      messages: [
        {
          key: body.entityId,
          value: JSON.stringify({
            eventId,
            correlationId: eventId,
            producerService: "api-gateway",
            occurredAt: new Date().toISOString(),
            payload: body,
          }),
        },
      ],
    });
    return { queued: true, topic: KAFKA_TOPICS.TRANSACTIONS_RAW, eventId };
  }

  async proxyMlWorkers<T>(path: string, body: unknown): Promise<T> {
    const baseUrl = process.env.ML_WORKERS_URL ?? "http://localhost:8081";
    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`ml-workers ${path} failed (${response.status}): ${text}`);
    }
    return (await response.json()) as T;
  }

  async listAlertCases(limit = 50, offset = 0) {
    return listRecentAlertCases(limit, offset);
  }
}
