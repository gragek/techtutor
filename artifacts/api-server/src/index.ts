import type { Server } from "node:http";
import { isOpenAIConfigured } from "@workspace/integrations-openai-ai-server";
import app from "./app";
import { logger } from "./lib/logger";
import { initMonitoring } from "./lib/monitoring";

initMonitoring();

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

let server: Server;

server = app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  if (!isOpenAIConfigured()) {
    logger.warn(
      "OPENAI_API_KEY is not set: AI chat, text-to-speech and image features will fail until it is added to .env",
    );
  }
});

function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down gracefully");
  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
  setTimeout(() => {
    logger.warn("Forced shutdown after timeout");
    process.exit(1);
  }, 15_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
