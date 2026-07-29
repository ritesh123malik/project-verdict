import crypto from "crypto";

import { verifyGithubWebhookSignature } from "../../src/lib/github/webhook-verify";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runSecretRotationDrill() {
  console.log("=== Running Volume 4 Zero-Downtime Secret Rotation Drill ===");

  const payload = Buffer.from(JSON.stringify({ action: "synchronize", pr: 99 }), "utf8");

  // 1. Initial Webhook Secret Configuration
  console.log("\n[STEP 1] Testing Webhook Signature with Active Secret A...");
  const secretA = "webhook-secret-phase-alpha-12345";
  process.env.GITHUB_WEBHOOK_SECRET = secretA;

  const hmacA = crypto.createHmac("sha256", secretA).update(payload).digest("hex");
  const signatureHeaderA = `sha256=${hmacA}`;

  assert(
    verifyGithubWebhookSignature(payload, signatureHeaderA) === true,
    "signature verified with Secret A",
  );
  console.log("✓ Webhook verification successful with Secret A.");

  // 2. Perform Secret Rotation Drill to Secret B
  console.log("\n[STEP 2] Performing Secret Rotation Drill to Secret B...");
  const secretB = "webhook-secret-phase-bravo-67890";
  process.env.GITHUB_WEBHOOK_SECRET = secretB;

  const hmacB = crypto.createHmac("sha256", secretB).update(payload).digest("hex");
  const signatureHeaderB = `sha256=${hmacB}`;

  // Signature signed with Secret A should now fail
  assert(
    verifyGithubWebhookSignature(payload, signatureHeaderA) === false,
    "old signature A rejected post-rotation",
  );

  // Signature signed with rotated Secret B must pass cleanly
  assert(
    verifyGithubWebhookSignature(payload, signatureHeaderB) === true,
    "new signature B accepted post-rotation",
  );

  console.log("✓ Zero-downtime secret rotation drill verified cleanly!");
}

runSecretRotationDrill().catch((err) => {
  console.error("Secret rotation drill failed:", err);
  process.exit(1);
});
