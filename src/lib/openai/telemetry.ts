import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

export interface AgentCallTelemetry {
  agentName: string;
  pipelineStage: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  model: string;
  success: boolean;
}

/**
 * Persists an AgentCall record to the database for operational telemetry and token tracking.
 * This function suppresses and logs its own errors to avoid crashing the pipeline over a telemetry failure.
 */
export let trackAgentCall = async (data: AgentCallTelemetry): Promise<void> => {
  try {
    await prisma.agentCall.create({
      data: {
        agentName: data.agentName,
        pipelineStage: data.pipelineStage,
        promptTokens: data.promptTokens,
        completionTokens: data.completionTokens,
        latencyMs: data.latencyMs,
        model: data.model,
        success: data.success,
      },
    });
  } catch (error: unknown) {
    // We log the telemetry failure, but we DO NOT throw. Telemetry should not break execution.
    logger.error("openai-telemetry", "Failed to persist AgentCall telemetry", {
      error: error.message,
      data,
    });
  }
};

export function __setTrackAgentCallForTesting(fn: typeof trackAgentCall) {
  trackAgentCall = fn;
}
