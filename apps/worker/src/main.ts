import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import pino from "pino";

export const QUEUE_NAMES = {
  EVALUATION: "simulation.evaluation",
  OUTBOX: "domain.outbox",
} as const;

export function getWorkerStatus() {
  return {
    status: "ok" as const,
    service: "worker",
    queues: Object.values(QUEUE_NAMES),
  };
}

async function main() {
  const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
  const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

  const outboxQueue = new Queue(QUEUE_NAMES.OUTBOX, { connection });
  const worker = new Worker(
    QUEUE_NAMES.OUTBOX,
    async (job) => {
      logger.info({ jobId: job.id, name: job.name }, "Processed outbox job");
    },
    { connection },
  );

  logger.info({ queues: Object.values(QUEUE_NAMES), queueName: outboxQueue.name }, "Worker ready");

  const shutdown = async () => {
    await worker.close();
    await outboxQueue.close();
    await connection.quit();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
