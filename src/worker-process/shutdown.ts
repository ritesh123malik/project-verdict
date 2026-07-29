import type { Worker } from "bullmq";

import { prisma } from "@/src/lib/db/client";
import { queueRedis } from "@/src/lib/queue/connection";
import { logger } from "@/src/lib/logger";

const SHUTDOWN_TIMEOUT_MS = 15_000;

let isShuttingDown = false;

export function setupGracefulShutdown(workers: Worker[]): void {
  const shutdown = async (signal: string) => {
    if (isShuttingDown) {
      logger.warn("worker-shutdown", `Forcefully terminating (received second signal: ${signal})`);
      process.exit(1);
    }

    isShuttingDown = true;
    logger.info("worker-shutdown", `Received ${signal}. Starting graceful shutdown...`);

    // Force exit timer if active workers hang
    const forceExitTimer = setTimeout(() => {
      logger.error(
        "worker-shutdown",
        `Shutdown timed out after ${SHUTDOWN_TIMEOUT_MS}ms. Forcing exit.`,
      );
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    try {
      // 1. Stop accepting new jobs and wait for in-flight jobs to complete
      logger.info("worker-shutdown", `Closing ${workers.length} BullMQ workers...`);
      await Promise.all(
        workers.map((w) =>
          w.close().catch((err) => {
            logger.error("worker-shutdown", `Error closing worker ${w.name}`, {
              error: err.message,
            });
          }),
        ),
      );
      logger.info("worker-shutdown", "All BullMQ workers stopped successfully.");

      // 2. Disconnect Prisma DB client
      logger.info("worker-shutdown", "Disconnecting Prisma client...");
      await prisma.$disconnect().catch((err) => {
        logger.error("worker-shutdown", "Error disconnecting Prisma", { error: err.message });
      });

      // 3. Close Redis connections
      logger.info("worker-shutdown", "Closing Redis connection...");
      await queueRedis.quit().catch((err) => {
        logger.error("worker-shutdown", "Error closing Redis connection", { error: err.message });
      });

      clearTimeout(forceExitTimer);
      logger.info("worker-shutdown", "Graceful shutdown complete. Exiting clean.");
      process.exit(0);
    } catch (err: unknown) {
      clearTimeout(forceExitTimer);
      logger.error("worker-shutdown", "Fatal error during shutdown", { error: err.message });
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
