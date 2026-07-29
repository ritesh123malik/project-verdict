import { NextRequest, NextResponse } from "next/server";

import { getRetryEffectiveness } from "@/src/lib/telemetry/aggregations";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const repositoryId = searchParams.get("repositoryId") ?? undefined;

  const report = await getRetryEffectiveness(repositoryId);
  return NextResponse.json(report);
}
