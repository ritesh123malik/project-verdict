import { NextRequest, NextResponse } from "next/server";

import { getStageTiming } from "@/src/lib/telemetry/aggregations";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pipelineRunId = searchParams.get("pipelineRunId");

  if (!pipelineRunId) {
    return NextResponse.json(
      { error: "Missing required query parameter 'pipelineRunId'" },
      { status: 400 },
    );
  }

  const report = await getStageTiming(pipelineRunId);
  return NextResponse.json(report);
}
