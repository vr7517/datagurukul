import http from "node:http";
import { ServiceHealthSchema } from "@datagurukul/contracts";
import pino from "pino";

export function buildAiHealthPayload() {
  return ServiceHealthSchema.parse({
    status: "ok",
    service: "ai-service",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  });
}

if (require.main === module) {
  const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
  const port = Number(process.env.AI_SERVICE_PORT ?? 4100);
  const server = http.createServer((req, res) => {
    if (req.url === "/health" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(buildAiHealthPayload()));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  server.listen(port, () => {
    logger.info({ port }, "AI service listening");
  });
}
