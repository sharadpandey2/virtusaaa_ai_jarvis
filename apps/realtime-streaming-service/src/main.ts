import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: true, credentials: true });
  const port = Number(process.env.PORT ?? 3009);
  await app.listen(port);
  console.log(`realtime-streaming-service listening on http://localhost:${port}`);
}

void bootstrap();
