import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

export interface ToolCallAuditData {
  agentName: string;
  toolName: string;
  arguments: unknown;
  result?: unknown;
  pipelineRunId?: string;
}

/**
 * Persists a ToolCallLog record to the database for full auditability of agent actions.
 * Logs failures natively so the execution pipeline doesn't crash from an audit logging failure,
 * but importantly, always captures what the AI attempted to do.
 */
export let auditToolCall = async (data: ToolCallAuditData): Promise<void> => {
  try {
    await prisma.toolCallLog.create({
      data: {
        agentName: data.agentName,
        toolName: data.toolName,
        arguments: data.arguments,
        result: data.result ?? null,
        pipelineRunId: data.pipelineRunId ?? null,
      },
    });
  } catch (error: unknown) {
    logger.error("openai-tool-audit", "Failed to persist ToolCallLog", {
      error: error.message,
      data,
    });
  }
};

export function __setAuditToolCallForTesting(fn: typeof auditToolCall) {
  auditToolCall = fn;
}
