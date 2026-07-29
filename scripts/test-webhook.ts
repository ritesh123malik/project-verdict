import { test } from "node:test";
import * as assert from "node:assert";
import * as crypto from "node:crypto";

import { verifyGithubWebhookSignature } from "../src/lib/github/webhook-verify";

// Ensure env is set for the test
process.env.GITHUB_WEBHOOK_SECRET = "test-secret";
import { env } from "../src/lib/env";

test("Webhook Signature Verification", async (t) => {
  const secret = env.GITHUB_WEBHOOK_SECRET;

  const payload = Buffer.from(
    JSON.stringify({ action: "opened", pull_request: { number: 1 } }),
    "utf8",
  );

  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payload);
  const validSignature = `sha256=${hmac.digest("hex")}`;

  await t.test("Valid signature passes", () => {
    assert.strictEqual(verifyGithubWebhookSignature(payload, validSignature), true);
  });

  await t.test("Tampered payload with same signature fails", () => {
    const tamperedPayload = Buffer.from(
      JSON.stringify({ action: "closed", pull_request: { number: 1 } }),
      "utf8",
    );
    assert.strictEqual(verifyGithubWebhookSignature(tamperedPayload, validSignature), false);
  });

  await t.test("Missing signature header is rejected", () => {
    assert.strictEqual(verifyGithubWebhookSignature(payload, null), false);
  });

  await t.test("Badly formatted signature header is rejected", () => {
    assert.strictEqual(verifyGithubWebhookSignature(payload, "md5=abcd"), false);
    assert.strictEqual(verifyGithubWebhookSignature(payload, "invalid_format"), false);
  });
});
