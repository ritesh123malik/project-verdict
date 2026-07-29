import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db/client";
import { calculatePipelineCost } from "@/src/lib/telemetry/aggregations";
import { getOrComputeCache } from "@/src/lib/cache/redis-cache";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pipelineRunId = searchParams.get("pipelineRunId");

  if (!pipelineRunId) {
    return NextResponse.json(
      { error: "Missing required query parameter 'pipelineRunId'" },
      { status: 400 },
    );
  }

  // Cache static telemetry cost calculations for 60 seconds
  const { data: report } = await getOrComputeCache(
    `telemetry:pipeline-cost:${pipelineRunId}`,
    () => calculatePipelineCost(pipelineRunId),
    { ttlSeconds: 60 },
  );

  return NextResponse.json(report);
}
