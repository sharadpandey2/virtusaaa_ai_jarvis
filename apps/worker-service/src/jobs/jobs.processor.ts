import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { Queue, Worker, type Job } from 'bullmq';
import { Redis } from 'ioredis';

export const DOMAIN_JOBS_QUEUE = 'domain-jobs';
export const DOMAIN_JOBS_DLQ = 'domain-jobs-dlq';

/**
 * BullMQ processor for background jobs. Jobs are added by api-service.
 * A job retries with exponential backoff; once attempts are used up,
 * the job is copied to the dead-letter queue for inspection.
 */
@Injectable()
export class JobsProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsProcessor.name);
  private connection?: Redis;
  private worker?: Worker;
  private dlq?: Queue;

  onModuleInit() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    this.connection = new Redis(url, { maxRetriesPerRequest: null });
    this.dlq = new Queue(DOMAIN_JOBS_DLQ, { connection: this.connection });

    this.worker = new Worker(
      DOMAIN_JOBS_QUEUE,
      async (job: Job) => this.process(job),
      { connection: this.connection, concurrency: Number(process.env.WORKER_CONCURRENCY ?? 5) },
    );

    this.worker.on('failed', (job, err) => {
      this.logger.warn(`Job ${job?.id ?? 'unknown'} failed: ${err.message}`);
      if (!job) return;
      const attempts = job.opts.attempts ?? 1;
      if (job.attemptsMade >= attempts) {
        void this.dlq?.add(
          job.name,
          { failedJobId: job.id, reason: err.message, data: job.data },
          { removeOnComplete: false, removeOnFail: false },
        );
      }
    });
  }

  private async process(job: Job): Promise<unknown> {
    this.logger.log(`Processing job ${job.name} (${job.id})`);
    switch (job.name) {
      case 'reconcile':
      case 'liquidity-forecast':
      case 'copilot-briefing':
        return { ok: true, jobId: job.id, handledBy: 'worker-service' };
      default:
        throw new Error(`Unknown job type: ${job.name}`);
    }
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.dlq?.close();
    this.connection?.disconnect();
  }
}
