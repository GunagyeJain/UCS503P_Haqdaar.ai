// Bundles the compiled API (dist/serverless.js, emitted by tsc with decorator metadata) and its
// ESM-only dependencies (NestJS 12) into one CommonJS file for Vercel's Node runtime, whose
// module loader does not support require() of ES modules.
import { build } from 'esbuild';

await build({
  entryPoints: ['dist/serverless.js'],
  outfile: 'build/serverless.cjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  sourcemap: false,
  logLevel: 'warning',
  // Optional peers Nest/pg/ws load only when installed; none are used here.
  external: [
    '@nestjs/microservices', '@nestjs/microservices/*', '@nestjs/websockets', '@nestjs/websockets/*',
    'class-validator', 'class-transformer', '@fastify/*', 'pg-native', 'bufferutil', 'utf-8-validate',
    'cache-manager', '@grpc/*', 'kafkajs', 'mqtt', 'nats', 'ioredis', 'amqplib', 'amqp-connection-manager',
  ],
});
console.log('bundled build/serverless.cjs');
