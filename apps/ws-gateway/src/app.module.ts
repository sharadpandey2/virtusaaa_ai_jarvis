import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { StreamGateway } from './stream.gateway.js';

@Module({
  controllers: [AppController],
  providers: [AppService, StreamGateway],
})
export class AppModule {}
