import 'reflect-metadata';
import fs from 'node:fs';
import net from 'node:net';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule, ObserveInstrument } from './app.module.js';

for (const file of ['.env.local', '.env']) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

function brokerReachable(broker: string, timeoutMs = 1500): Promise<boolean> {
  const first = broker.split(',')[0]!.trim();
  const separator = first.lastIndexOf(':');
  const host = separator === -1 ? first : first.slice(0, separator);
  const port = separator === -1 ? 9092 : Number(first.slice(separator + 1));
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const finish = (reachable: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

async function bootstrap() {
  const broker = process.env.KAFKA_BROKER || 'localhost:9092';
  if (!(await brokerReachable(broker))) {
    const message =
      `[worker-service] Kafka broker ${broker} is not reachable. ` +
      'Kafka event processing is idle in this process. ' +
      'Start Kafka (docker compose -f infra/docker-compose.yml up kafka) or set KAFKA_BROKER, then restart. ' +
      'Set KAFKA_REQUIRED=1 to fail at startup instead.';
    if (process.env.KAFKA_REQUIRED === '1') {
      console.error(message);
      process.exit(1);
    }
    console.warn(message);
    // Keep the process alive so `nest start --watch` stays up without Kafka.
    setInterval(() => {}, 60_000);
    return;
  }

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    instrument: ObserveInstrument,
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'worker-service',
        brokers: [broker],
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
