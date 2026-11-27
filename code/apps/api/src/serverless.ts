import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { config } from './config';

/**
 * Serverless entry point (Vercel). The same Nest application as main.ts, without
 * app.listen() and without the phone-line WebSocket, which needs a long-lived server.
 * One application instance is created per warm function and reused across requests.
 */
type Handler = (req: IncomingMessage, res: ServerResponse) => void;

let ready: Promise<Handler> | undefined;

async function create(): Promise<Handler> {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'warn', 'error'] });
  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.corsOrigins, methods: ['GET', 'POST', 'PATCH'], maxAge: 3600 });
  await app.init();
  return app.getHttpAdapter().getInstance() as Handler;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  ready ??= create().catch((err) => {
    ready = undefined; // let the next request retry a failed cold start
    throw err;
  });
  (await ready)(req, res);
}
