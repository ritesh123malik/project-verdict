import { test } from "node:test";
import * as assert from "node:assert";

import { z } from "zod";

import { enqueuePrIngestion } from "../src/lib/queue/queues";

test("Queue payload validation", async (t) => {
  await t.test("Rejects malformed payload at enqueue time", async () => {
    try {
      // @ts-expect-error intentionally passing bad data
      await enqueuePrIngestion({
        pipelineRunId: "run-123",
        repositoryFullName: "foo/bar",
        // missing prNumber
      });
      assert.fail("Should have thrown validation error");
    } catch (err) {
      assert.ok(err instanceof z.ZodError);
    }
  });
});
