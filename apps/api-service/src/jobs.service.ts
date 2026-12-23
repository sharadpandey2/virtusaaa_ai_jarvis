import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";
import { Redis } from "ioredis";

export const DOMAIN_JOBS_QUEUE = "domain-jobs";

@Injectable()
export class JobsService implements OnModuleDestroy {
  private connection?: Redis;
  private queue?: Queue;

  private getQueue(): Queue {
    if (!this.queue) {
      this.connection = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
        maxRetriesPerRequest: null,
        lazyConnect: true,
      });
      this.queue = new Queue(DOMAIN_JOBS_QUEUE, { connection: this.connection });
    }
    return this.queue;
  }

  async enqueue(name: string, data: Record<string, unknown>) {
    const job = await this.getQueue().add(name, data, {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    });
    return { jobId: job.id, name: job.name, status: "queued" };
  }

  async onModuleDestroy() {
    await this.queue?.close();
    this.connection?.disconnect();
  }
}
