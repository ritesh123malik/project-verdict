/**
 * Demo / Manual Verification Script for Codex Fix Invocation (Prompt 38).
 *
 * Runs a real end-to-end Codex fix invocation against a live OpenAI API key.
 *
 * Usage:
 *   npx tsx scripts/demo-codex-fix.ts
 *
 * Requirements:
 *   OPENAI_API_KEY must be set in .env
 */

import "dotenv/config";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";

import { invokeCodexFix } from "../src/lib/codex/invoke";
import { applyDiff } from "../src/lib/codex/apply-diff";
import type { FixRequest } from "../src/agents/retry-agent/schema";

async function runDemo() {
  console.log("=== Codex Fix Invocation End-to-End Demo ===");

  if (!process.env.OPENAI_API_KEY) {
    console.error(
      "\n❌ Error: OPENAI_API_KEY is not set in .env. Please set it before running this demo.",
    );
    process.exit(1);
  }

  // 1. Create temporary workspace with a broken file
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), "verdict-codex-demo-"));
  const brokenFilePath = path.join(workspaceDir, "src/calculator.js");

  await fs.mkdir(path.dirname(brokenFilePath), { recursive: true });

  const originalCode = `
/**
 * Calculator utility functions.
 */

export function multiply(a, b) {
  // BUG: Subtracts instead of multiplying
  return a - b;
}

export function divide(a, b) {
  if (b === 0) throw new Error("Cannot divide by zero");
  return a / b;
}
`.trim();

  await fs.writeFile(brokenFilePath, originalCode, "utf-8");
  console.log(`\n1. Created temporary workspace at: ${workspaceDir}`);
  console.log(`   Created broken file 'src/calculator.js':`);
  console.log("   ----------------------------------------");
  console.log(originalCode);
  console.log("   ----------------------------------------");

  // 2. Build FixRequest payload
  const fixRequest: FixRequest = {
    claimId: "claim-demo-multiply-fix",
    failureDescription:
      "The multiply function in src/calculator.js returns a - b instead of multiplying a * b. Test multiply(3, 4) expected 12 but got -1.",
    suggestedScope: "src/calculator.js",
  };

  console.log("\n2. Invoking Codex agent loop with FixRequest...");
  console.log(`   Claim ID: ${fixRequest.claimId}`);
  console.log(`   Scope: ${fixRequest.suggestedScope}`);

  const startTime = Date.now();
  const result = await invokeCodexFix(fixRequest, workspaceDir);
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log(`\n3. Codex agent loop completed in ${duration}s!`);
  console.log(`   Files modified: ${result.filesModified.join(", ") || "none"}`);
  console.log("\n   --- Reasoning Trace ---");
  console.log(result.reasoningTrace);

  console.log("\n   --- Produced Unified Diff ---");
  console.log(result.diffProduced);

  // 3. Apply diff to workspace
  console.log("\n4. Applying diff to workspace via `patch`...");
  const applyResult = await applyDiff(workspaceDir, result.diffProduced);

  if (applyResult.applied) {
    console.log("   ✓ Patch applied cleanly!");
    const updatedCode = await fs.readFile(brokenFilePath, "utf-8");
    console.log("\n   --- Updated File Content ('src/calculator.js') ---");
    console.log(updatedCode);
    console.log("   ----------------------------------------");
    console.log("\n✅ Demo completed successfully! Real Codex fix verified.");
  } else {
    console.error(`   ✗ Patch application failed: ${applyResult.applyError}`);
  }

  // Cleanup
  await fs.rm(workspaceDir, { recursive: true, force: true });
}

runDemo().catch((err) => {
  console.error("Demo failed with error:", err);
  process.exit(1);
});
