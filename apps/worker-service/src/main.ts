import 'reflect-metadata';
import fs from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule, ObserveInstrument } from './app.module.js';

for (const file of ['.env.local', '.env']) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    instrument: ObserveInstrument,
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'worker-service',
        brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
      },
      consumer: {
        groupId: 'worker-service-consumer',
      },
    },
  });
  await app.listen();
  console.log('worker-service started');
}

void bootstrap();
