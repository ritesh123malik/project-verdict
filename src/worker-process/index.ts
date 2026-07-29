import "dotenv/config";
import http from "http";

import type { Worker } from "bullmq";

import { setupGracefulShutdown } from "./shutdown";
import { CONCURRENCY_SETTINGS } from "./concurrency";

import { logger } from "@/src/lib/logger";

// Import all 10 queue workers
import { diffParsingWorker } from "@/src/agents/diff-parse/worker";
import { claimExtractionWorker } from "@/src/agents/claim-extractor/worker";
import { verificationPlanningWorker } from "@/src/agents/verification-planner/worker";
import { repoCloneWorker } from "@/src/agents/repo-clone/worker";
import { sandboxExecutionWorker } from "@/src/agents/sandbox-execution/worker";
import { evidenceCollectionWorker } from "@/src/agents/evidence-collector/worker";
import { evaluationWorker } from "@/src/agents/evaluation-engine/worker";
import { retryOrchestrationWorker } from "@/src/agents/retry-orchestration/worker";
import { codexFixWorker } from "@/src/agents/codex-fix/worker";
import { scoringWorker } from "@/src/agents/scoring/worker";

// All active workers managed by this process
const activeWorkers: Worker[] = [
  diffParsingWorker,
  claimExtractionWorker,
  verificationPlanningWorker,
  repoCloneWorker,
  sandboxExecutionWorker,
  evidenceCollectionWorker,
  evaluationWorker,
  retryOrchestrationWorker,
  codexFixWorker,
  scoringWorker,
];

// Apply concurrency settings explicitly
for (const w of activeWorkers) {
  const targetConcurrency = CONCURRENCY_SETTINGS[w.name] ?? 5;
  w.concurrency = targetConcurrency;
  logger.info(
    "worker-process",
    `Worker listening on queue '${w.name}' with concurrency ${targetConcurrency}`,
  );
}

// --------------------------------------------------------------------------
// Lightweight Health Check HTTP Server (for hosting platform monitoring)
// --------------------------------------------------------------------------
const HEALTH_PORT = parseInt(process.env.PORT || "3001", 10);

const server = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/") {
    const status = {
      status: "healthy",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      activeWorkers: activeWorkers.map((w) => ({
        queue: w.name,
        concurrency: w.concurrency,
        running: w.isRunning(),
      })),
      memoryUsageMb: {
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
        heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      },
    };

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(status, null, 2));
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not Found");
});

server.listen(HEALTH_PORT, () => {
  logger.info("worker-process", `Health check endpoint listening on port ${HEALTH_PORT} (/health)`);
});

// Setup signal handling for graceful shutdown
setupGracefulShutdown(activeWorkers);

logger.info(
  "worker-process",
  `Verdict worker process started successfully (${activeWorkers.length} queues online).`,
);
