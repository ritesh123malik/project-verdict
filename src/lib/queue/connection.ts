import Redis from "ioredis";

import { env } from "@/src/lib/env";

// We create a shared Redis connection specifically for BullMQ.
// This is separate from other generic cache usage to allow connection tuning
// specifically for queue processing (e.g. maxRetriesPerRequest: null is required by BullMQ).
export const queueRedis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});
