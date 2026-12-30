import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JwtVerifier } from './jwt-verifier.js';
import { StreamGateway } from './stream.gateway.js';
import { WsAuthGuard } from './auth.guard.js';

@Module({
  controllers: [AppController],
  providers: [AppService, JwtVerifier, WsAuthGuard, StreamGateway],
})
export class AppModule {}
