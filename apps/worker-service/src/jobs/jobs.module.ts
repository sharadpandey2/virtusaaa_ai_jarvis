import { Module } from '@nestjs/common';
import { JobsProcessor } from './jobs.processor.js';
import { AppModule as MatchingModule } from '../matching-engine/app.module.js';
import { AppModule as MlOrchestratorModule } from '../ml-orchestrator/app.module.js';
import { AppModule as GenAiCopilotModule } from '../genai-copilot/app.module.js';

@Module({
  imports: [MatchingModule, MlOrchestratorModule, GenAiCopilotModule],
  providers: [JobsProcessor],
})
export class JobsModule {}
