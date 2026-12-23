import { Module } from '@nestjs/common';
import { JobsProcessor } from './jobs.processor.js';

@Module({
  providers: [JobsProcessor],
})
export class JobsModule {}
