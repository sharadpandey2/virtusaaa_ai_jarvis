import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { Queue, Worker, type Job } from 'bullmq';
import { Redis } from 'ioredis';
import {
  AppService as MatchingService,
  type ReconcileBatchResult,
} from '../matching-engine/app.service.js';
import { AppService as MlOrchestratorService } from '../ml-orchestrator/app.service.js';
import {
  AppService as GenAiCopilotService,
  type CopilotQueryPayload,
} from '../genai-copilot/app.service.js';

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

  constructor(
    private readonly matching: MatchingService,
    private readonly mlOrchestrator: MlOrchestratorService,
    private readonly copilot: GenAiCopilotService,
  ) {}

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
    const data = (job.data ?? {}) as Record<string, unknown>;
    switch (job.name) {
      case 'reconcile': {
        const result: ReconcileBatchResult | unknown = await this.matching.reconcileBatch(data);
        return { jobId: job.id, job: job.name, result };
      }
      case 'liquidity-forecast': {
        if (typeof data.account_id !== 'string' || data.account_id.length === 0) {
          throw new Error('liquidity-forecast job requires data.account_id');
        }
        const result = await this.mlOrchestrator.runLiquidityForecast(data);
        return { jobId: job.id, job: job.name, result };
      }
      case 'copilot-briefing': {
        if (typeof data.query !== 'string' || data.query.trim().length === 0) {
          throw new Error('copilot-briefing job requires data.query');
        }
        const result = await this.copilot.generateBriefing(data as unknown as CopilotQueryPayload);
        return { jobId: job.id, job: job.name, result };
      }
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
