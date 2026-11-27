import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { config } from './config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'warn', 'error'] });
  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.corsOrigins, methods: ['GET', 'POST', 'PATCH'], maxAge: 3600 });
  app.enableShutdownHooks();
  await app.listen(config.port);
  Logger.log(`Haqdaar.ai API listening on http://localhost:${config.port}/api`, 'Bootstrap');
}

void bootstrap();
