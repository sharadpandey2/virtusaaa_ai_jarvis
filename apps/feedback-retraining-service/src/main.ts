import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT ?? 3008);
  await app.listen(port);
  console.log(`feedback-retraining-service listening on http://localhost:${port}`);
}

void bootstrap();
