import { NextResponse } from "next/server";
import Redis from "ioredis";

import { prisma } from "@/src/lib/db/client";
import { env } from "@/src/lib/env";

export async function GET() {
  const startTime = Date.now();
  const checks: Record<string, { status: "healthy" | "unhealthy"; latencyMs: number }> = {};
  let overallHealthy = true;

  const dbStart = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = { status: "healthy", latencyMs: Date.now() - dbStart };
  } catch {
    checks.database = { status: "unhealthy", latencyMs: Date.now() - dbStart };
    overallHealthy = false;
  }

  const redisStart = Date.now();
  let redis: Redis | null = null;
  try {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2500,
      lazyConnect: true,
    });
    await redis.connect();
    const pong = await redis.ping();
    if (pong !== "PONG") {
      throw new Error("unexpected ping response");
    }
    checks.redis = { status: "healthy", latencyMs: Date.now() - redisStart };
  } catch {
    checks.redis = { status: "unhealthy", latencyMs: Date.now() - redisStart };
    overallHealthy = false;
  } finally {
    if (redis) {
      try {
        await redis.quit();
      } catch {
        redis.disconnect();
      }
    }
  }

  const responseStatus = overallHealthy ? 200 : 503;

  return NextResponse.json(
    {
      status: overallHealthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startTime,
      checks,
    },
    { status: responseStatus },
  );
}
