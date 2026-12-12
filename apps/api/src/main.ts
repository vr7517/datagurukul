import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import pino from "pino";
import { AppModule } from "./app.module";
import { validateApiEnv } from "./config/env";

async function bootstrap() {
  const env = validateApiEnv();
  const logger = pino({ level: env.LOG_LEVEL });
  const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });

  app.enableCors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  });

  await app.listen(env.API_PORT);
  logger.info({ port: env.API_PORT, env: env.NODE_ENV }, "DataGurukul API listening");
}

bootstrap();
