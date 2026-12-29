import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JwtVerifier } from './jwt-verifier.js';
import { StreamGateway } from './stream.gateway.js';

@Module({
  controllers: [AppController],
  providers: [AppService, JwtVerifier, StreamGateway],
})
export class AppModule {}
