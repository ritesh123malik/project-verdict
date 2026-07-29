import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

// ----------------------------------------------------------------------------
// Model Pricing Map (USD per 1,000,000 tokens)
// ----------------------------------------------------------------------------
export interface ModelPricing {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
}

export const MODEL_PRICING: Record<string, ModelPricing> = {
  "gpt-4o-2024-08-06": { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10.0 },
  "gpt-4o": { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10.0 },
  "gpt-4o-mini": { inputPerMillionUsd: 0.15, outputPerMillionUsd: 0.6 },
  "llama-3.3-70b-versatile": { inputPerMillionUsd: 0.59, outputPerMillionUsd: 0.79 },
  "llama-3.1-8b-instant": { inputPerMillionUsd: 0.05, outputPerMillionUsd: 0.08 },
  default: { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10.0 },
};

export function calculateCostForTokens(
  model: string,
  promptTokens: number,
  completionTokens: number,
): number {
  const defaultPricing: ModelPricing = { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10.0 };
  const pricing = MODEL_PRICING[model] ?? MODEL_PRICING.default ?? defaultPricing;
  const inputCost = (promptTokens / 1_000_000) * pricing.inputPerMillionUsd;
  const outputCost = (completionTokens / 1_000_000) * pricing.outputPerMillionUsd;
  return Math.round((inputCost + outputCost) * 100_000) / 100_000; // 5 decimal places
}

// ----------------------------------------------------------------------------
// 1. Pipeline Cost Aggregation
// ----------------------------------------------------------------------------
export interface AgentCostBreakdown {
  agentName: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  callsCount: number;
}

export interface PipelineCostReport {
  pipelineRunId: string;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalCostUsd: number;
  agentBreakdown: AgentCostBreakdown[];
  isPartial: boolean;
}

export async function calculatePipelineCost(pipelineRunId: string): Promise<PipelineCostReport> {
  try {
    const pipelineRun = await prisma.pipelineRun.findUnique({
      where: { id: pipelineRunId },
      select: { createdAt: true, updatedAt: true, status: true },
    });

    if (!pipelineRun) {
      return {
        pipelineRunId,
        totalPromptTokens: 0,
        totalCompletionTokens: 0,
        totalCostUsd: 0,
        agentBreakdown: [],
        isPartial: true,
      };
    }

    // Query AgentCall records recorded during the pipeline run's timeframe
    const calls = await prisma.agentCall.findMany({
      where: {
        createdAt: {
          gte: new Date(pipelineRun.createdAt.getTime() - 2000), // 2s buffer for early logs
          lte: new Date(pipelineRun.updatedAt.getTime() + 2000),
        },
      },
    });

    const agentMap = new Map<string, AgentCostBreakdown>();
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalCostUsd = 0;

    for (const call of calls) {
      totalPromptTokens += call.promptTokens;
      totalCompletionTokens += call.completionTokens;

      const cost = calculateCostForTokens(call.model, call.promptTokens, call.completionTokens);
      totalCostUsd += cost;

      const key = `${call.agentName}:${call.model}`;
      const existing = agentMap.get(key) ?? {
        agentName: call.agentName,
        model: call.model,
        promptTokens: 0,
        completionTokens: 0,
        costUsd: 0,
        callsCount: 0,
      };

      existing.promptTokens += call.promptTokens;
      existing.completionTokens += call.completionTokens;
      existing.costUsd = Math.round((existing.costUsd + cost) * 100_000) / 100_000;
      existing.callsCount += 1;

      agentMap.set(key, existing);
    }

    return {
      pipelineRunId,
      totalPromptTokens,
      totalCompletionTokens,
      totalCostUsd: Math.round(totalCostUsd * 100_000) / 100_000,
      agentBreakdown: Array.from(agentMap.values()),
      isPartial: pipelineRun.status !== "complete" && pipelineRun.status !== "failed",
    };
  } catch (err: unknown) {
    logger.warn("telemetry-aggregations", "Failed to compute pipeline cost, degrading", {
      pipelineRunId,
      error: err.message,
    });
    return {
      pipelineRunId,
      totalPromptTokens: 0,
      totalCompletionTokens: 0,
      totalCostUsd: 0,
      agentBreakdown: [],
      isPartial: true,
    };
  }
}

// ----------------------------------------------------------------------------
// 2. Stage Timing Aggregation
// ----------------------------------------------------------------------------
export interface StageTimingItem {
  stage: string;
  startedAt: Date;
  endedAt: Date;
  durationMs: number;
}

export interface StageTimingReport {
  pipelineRunId: string;
  stages: StageTimingItem[];
  totalDurationMs: number;
  isPartial: boolean;
}

export async function getStageTiming(pipelineRunId: string): Promise<StageTimingReport> {
  try {
    const run = await prisma.pipelineRun.findUnique({
      where: { id: pipelineRunId },
      include: {
        stateTransitions: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!run || run.stateTransitions.length < 2) {
      return {
        pipelineRunId,
        stages: [],
        totalDurationMs: 0,
        isPartial: true,
      };
    }

    const transitions = run.stateTransitions;
    const stages: StageTimingItem[] = [];
    let totalDurationMs = 0;

    for (let i = 0; i < transitions.length - 1; i++) {
      const current = transitions[i];
      const next = transitions[i + 1];

      if (!current || !next) continue;

      const startedAt = current.createdAt;
      const endedAt = next.createdAt;
      const durationMs = endedAt.getTime() - startedAt.getTime();

      stages.push({
        stage: current.toState,
        startedAt,
        endedAt,
        durationMs: Math.max(0, durationMs),
      });

      totalDurationMs += Math.max(0, durationMs);
    }

    return {
      pipelineRunId,
      stages,
      totalDurationMs,
      isPartial: run.status !== "complete" && run.status !== "failed",
    };
  } catch (err: unknown) {
    logger.warn("telemetry-aggregations", "Failed to compute stage timing, degrading", {
      pipelineRunId,
      error: err.message,
    });
    return {
      pipelineRunId,
      stages: [],
      totalDurationMs: 0,
      isPartial: true,
    };
  }
}

// ----------------------------------------------------------------------------
// 3. Retry Effectiveness Aggregation
// ----------------------------------------------------------------------------
export interface RetryCategoryBreakdown {
  category: string;
  totalClaims: number;
  successfulFixes: number;
  effectivenessRate: number;
}

export interface RetryEffectivenessReport {
  totalClaimsWithRetry: number;
  successfulFixes: number;
  retryEffectivenessRate: number; // Percentage 0 - 100
  breakdownByCategory: RetryCategoryBreakdown[];
}

export async function getRetryEffectiveness(
  repositoryId?: string,
): Promise<RetryEffectivenessReport> {
  try {
    // Find all claims that triggered at least 1 retry attempt
    const claims = await prisma.claim.findMany({
      where: {
        ...(repositoryId ? { pullRequest: { repositoryId } } : {}),
        retryAttempts: {
          some: {},
        },
      },
      include: {
        verdict: true,
        retryAttempts: true,
      },
    });

    if (claims.length === 0) {
      return {
        totalClaimsWithRetry: 0,
        successfulFixes: 0,
        retryEffectivenessRate: 0,
        breakdownByCategory: [],
      };
    }

    let successfulFixes = 0;
    const categoryMap = new Map<string, { total: number; success: number }>();

    for (const claim of claims) {
      const isConfirmed = claim.verdict?.verdict === "confirmed";
      if (isConfirmed) {
        successfulFixes += 1;
      }

      const cat = claim.category || "other";
      const existing = categoryMap.get(cat) ?? { total: 0, success: 0 };
      existing.total += 1;
      if (isConfirmed) existing.success += 1;
      categoryMap.set(cat, existing);
    }

    const totalClaimsWithRetry = claims.length;
    const retryEffectivenessRate =
      Math.round((successfulFixes / totalClaimsWithRetry) * 100 * 100) / 100;

    const breakdownByCategory: RetryCategoryBreakdown[] = Array.from(categoryMap.entries()).map(
      ([category, stats]) => ({
        category,
        totalClaims: stats.total,
        successfulFixes: stats.success,
        effectivenessRate: Math.round((stats.success / stats.total) * 100 * 100) / 100,
      }),
    );

    return {
      totalClaimsWithRetry,
      successfulFixes,
      retryEffectivenessRate,
      breakdownByCategory,
    };
  } catch (err: unknown) {
    logger.warn("telemetry-aggregations", "Failed to compute retry effectiveness, degrading", {
      error: err.message,
    });
    return {
      totalClaimsWithRetry: 0,
      successfulFixes: 0,
      retryEffectivenessRate: 0,
      breakdownByCategory: [],
    };
  }
}
