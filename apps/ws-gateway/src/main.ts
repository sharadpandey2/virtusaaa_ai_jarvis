import 'reflect-metadata';
import fs from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';
import type { ServerOptions } from 'socket.io';
import { AppModule } from './app.module.js';

class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;

  async connectToRedis() {
    const url = process.env.REDIS_URL;
    if (!url) return;
    const pub = new Redis(url, { lazyConnect: true });
    const sub = pub.duplicate();
    await pub.connect();
    await sub.connect();
    this.adapterConstructor = createAdapter(pub, sub);
  }

  createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, options);
    if (this.adapterConstructor) server.adapter(this.adapterConstructor);
    return server;
  }
}

for (const file of ['.env.local', '.env']) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:3001';
  app.enableCors({ origin: corsOrigin, credentials: true });
  if (process.env.KAFKA_BROKER) {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.KAFKA,
      options: {
        client: { clientId: 'ws-gateway', brokers: [process.env.KAFKA_BROKER] },
        consumer: { groupId: 'ws-gateway-consumer' },
      },
    });
    await app.startAllMicroservices();
  }
  const redisAdapter = new RedisIoAdapter(app);
  await redisAdapter.connectToRedis();
  app.useWebSocketAdapter(redisAdapter);
  const port = Number(process.env.PORT ?? 3009);
  await app.listen(port);
  console.log(`ws-gateway listening on http://localhost:${port}`);
}

void bootstrap();
