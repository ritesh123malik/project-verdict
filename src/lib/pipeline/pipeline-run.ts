import { PipelineState } from "./state-machine";

import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

export async function createPipelineRun(pullRequestId: string): Promise<{ id: string }> {
  logger.info("pipeline-run", `Creating new pipeline run for PR ${pullRequestId}`);

  const run = await prisma.pipelineRun.create({
    data: {
      pullRequestId,
      status: PipelineState.RECEIVED,
    },
  });

  return run;
}
