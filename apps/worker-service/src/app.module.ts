import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppModule as IngestionModule } from './ingestion/app.module.js';
import { AppModule as MatchingModule } from './matching-engine/app.module.js';
import { AppModule as MlOrchestratorModule } from './ml-orchestrator/app.module.js';
import { AppModule as GraphCorrelationModule } from './graph-correlation/app.module.js';
import { AppModule as GenAiCopilotModule } from './genai-copilot/app.module.js';
import { AppModule as FeedbackRetrainingModule } from './feedback-retraining/app.module.js';
import { AppModule as AlertCaseModule } from './alert-case/app.module.js';
import { AppModule as AuditComplianceModule } from './audit-compliance/app.module.js';
import { JobsModule } from './jobs/jobs.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      enabled: Boolean(process.env.OBSERVE_APP_KEY && process.env.OBSERVE_APP_SECRET),
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'worker-service',
    }),
    IngestionModule,
    MatchingModule,
    MlOrchestratorModule,
    GraphCorrelationModule,
    GenAiCopilotModule,
    FeedbackRetrainingModule,
    AlertCaseModule,
    AuditComplianceModule,
    JobsModule,
  ],
})
export class AppModule {}
