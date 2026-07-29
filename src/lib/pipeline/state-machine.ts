export enum PipelineState {
  RECEIVED = "received",
  PARSING = "parsing",
  CLAIMS_EXTRACTED = "claims_extracted",
  PLANNING = "planning",
  CLONING = "cloning",
  EXECUTING = "executing",
  COLLECTING_EVIDENCE = "collecting_evidence",
  EVALUATING = "evaluating",
  SCORING = "scoring",
  COMPLETE = "complete",
  FAILED = "failed",
  RETRYING = "retrying", // Anticipating Prompt 35
}

// Strict transition rules
export const VALID_TRANSITIONS: Record<PipelineState, PipelineState[]> = {
  [PipelineState.RECEIVED]: [PipelineState.PARSING, PipelineState.FAILED],
  [PipelineState.PARSING]: [PipelineState.CLAIMS_EXTRACTED, PipelineState.FAILED],
  [PipelineState.CLAIMS_EXTRACTED]: [PipelineState.PLANNING, PipelineState.FAILED],
  [PipelineState.PLANNING]: [PipelineState.CLONING, PipelineState.FAILED],
  [PipelineState.CLONING]: [PipelineState.EXECUTING, PipelineState.FAILED],
  [PipelineState.EXECUTING]: [PipelineState.COLLECTING_EVIDENCE, PipelineState.FAILED],
  [PipelineState.COLLECTING_EVIDENCE]: [PipelineState.EVALUATING, PipelineState.FAILED],
  [PipelineState.EVALUATING]: [PipelineState.SCORING, PipelineState.RETRYING, PipelineState.FAILED],
  [PipelineState.SCORING]: [PipelineState.COMPLETE, PipelineState.FAILED],
  [PipelineState.COMPLETE]: [],
  [PipelineState.FAILED]: [PipelineState.RETRYING],
  [PipelineState.RETRYING]: [
    PipelineState.PLANNING,
    PipelineState.EXECUTING,
    PipelineState.SCORING,
    PipelineState.FAILED,
  ],
};

import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

export async function transitionPipelineState(
  pipelineRunId: string,
  nextState: PipelineState,
  jobId?: string,
): Promise<boolean> {
  const run = await prisma.pipelineRun.findUnique({
    where: { id: pipelineRunId },
  });

  if (!run) {
    logger.error("pipeline-state-machine", `PipelineRun ${pipelineRunId} not found`);
    return false;
  }

  const currentState = run.status as PipelineState;

  if (currentState === nextState) {
    // Idempotent transition is fine, just log and return
    return true;
  }

  const allowedNextStates = VALID_TRANSITIONS[currentState] || [];
  if (!allowedNextStates.includes(nextState)) {
    logger.warn(
      "pipeline-state-machine",
      `Illegal state transition attempted: ${currentState} -> ${nextState} for run ${pipelineRunId}`,
    );
    return false;
  }

  await prisma.$transaction(async (tx) => {
    await tx.pipelineRun.update({
      where: { id: pipelineRunId },
      data: { status: nextState },
    });

    await tx.pipelineStateTransition.create({
      data: {
        pipelineRunId,
        fromState: currentState,
        toState: nextState,
        jobId: jobId || "system",
      },
    });
  });

  logger.info(
    "pipeline-state-machine",
    `Transitioned run ${pipelineRunId} from ${currentState} to ${nextState}`,
  );
  return true;
}
