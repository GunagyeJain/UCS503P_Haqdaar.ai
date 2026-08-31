import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { loadEnv } from "./config/env";

async function bootstrap() {
  const env = loadEnv();

  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: env.CORS_ORIGINS.split(",").map((s) => s.trim()),
  });

  await app.listen(env.API_PORT);
  // eslint-disable-next-line no-console
  console.log(`Haqdaar.ai API listening on :${env.API_PORT}`);
}

bootstrap();
