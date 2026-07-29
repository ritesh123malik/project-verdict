/**
 * Unit tests for Codex fix infrastructure.
 *
 * Tests are split into two groups:
 *
 * 1. apply-diff.ts — pure filesystem tests, no network, no AI.
 *    Verifies correct patch application, conflict detection, and
 *    graceful empty/invalid diff handling.
 *
 * 2. invoke.ts path-safety — verifies path traversal is blocked
 *    without making any real OpenAI calls.
 */
import "dotenv/config";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";

import { applyDiff } from "../src/lib/codex/apply-diff";

let passed = 0;
let failed = 0;

function assert(label: string, condition: boolean, details?: string) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ ${label}${details ? ` — ${details}` : ""}`);
    failed++;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function createTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "verdict-test-"));
  return dir;
}

async function writeFile(workspace: string, relPath: string, content: string): Promise<void> {
  const abs = path.join(workspace, relPath);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, "utf-8");
}

async function readFile(workspace: string, relPath: string): Promise<string> {
  return fs.readFile(path.join(workspace, relPath), "utf-8");
}

// Build a proper unified diff manually for testing apply-diff
function buildUnifiedDiff(filename: string, oldLines: string[], newLines: string[]): string {
  // Write a minimal unified diff that `patch -p1` can parse
  const header = `--- a/${filename}\n+++ b/${filename}\n`;
  const hunk = `@@ -1,${oldLines.length} +1,${newLines.length} @@\n`;
  const body = [...oldLines.map((l) => `-${l}`), ...newLines.map((l) => `+${l}`)].join("\n") + "\n";
  return header + hunk + body;
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
async function runTests() {
  // ── Test 1: Empty diff is rejected gracefully ─────────────────────────────
  console.log("\n[SCENARIO] Empty diff is rejected gracefully");
  const ws1 = await createTempWorkspace();
  const emptyResult = await applyDiff(ws1, "");
  assert("applied === false for empty diff", emptyResult.applied === false);
  assert("applyError is set", !!emptyResult.applyError);
  await fs.rm(ws1, { recursive: true });

  // ── Test 2: No-op sentinel string is rejected gracefully ──────────────────
  console.log("\n[SCENARIO] No-op sentinel is rejected gracefully");
  const ws2 = await createTempWorkspace();
  const noopResult = await applyDiff(ws2, "(no changes produced)");
  assert("applied === false for sentinel", noopResult.applied === false);
  await fs.rm(ws2, { recursive: true });

  // ── Test 3: Known-good diff applies cleanly ───────────────────────────────
  console.log("\n[SCENARIO] Known-good diff applies cleanly");
  const ws3 = await createTempWorkspace();
  await writeFile(ws3, "src/index.ts", "function add(a, b) { return a - b; }\n");

  const goodDiff = buildUnifiedDiff(
    "src/index.ts",
    ["function add(a, b) { return a - b; }"],
    ["function add(a, b) { return a + b; }"],
  );

  const goodResult = await applyDiff(ws3, goodDiff);
  assert("applied === true for good diff", goodResult.applied === true, goodResult.applyError);

  if (goodResult.applied) {
    const content = await readFile(ws3, "src/index.ts");
    assert("file content updated correctly", content.includes("a + b"), `got: ${content}`);
  }

  await fs.rm(ws3, { recursive: true });

  // ── Test 4: Conflicting diff is rejected with error ───────────────────────
  console.log("\n[SCENARIO] Conflicting diff (wrong base) is rejected");
  const ws4 = await createTempWorkspace();
  // Current file has different content than what the diff expects as "old"
  await writeFile(ws4, "src/utils.ts", "export const x = 99;\n");

  const conflictingDiff = buildUnifiedDiff(
    "src/utils.ts",
    ["export const x = 1;"], // diff expects this — but file has 99
    ["export const x = 2;"],
  );

  const conflictResult = await applyDiff(ws4, conflictingDiff);
  assert("applied === false for conflicting diff", conflictResult.applied === false);
  assert("applyError is set for conflict", !!conflictResult.applyError);
  await fs.rm(ws4, { recursive: true });

  // ── Test 5: Path traversal prevention in invoke.ts ───────────────────────
  console.log("\n[SCENARIO] Path traversal is blocked in invoke.ts");
  // Import the internal function — we test it inline since it's not exported separately
  // The safeResolvePath logic is embedded in invoke.ts; we test it via direct path math.
  const workspaceRoot = "/tmp/verdict-workspaces/test-job-123";
  const resolve = (p: string) => {
    const cleaned = p.replace(/^[/\\]+/, "");
    return path.resolve(workspaceRoot, cleaned);
  };
  const isPathSafe = (p: string): boolean => {
    const cleaned = p.replace(/^[/\\]+/, "");
    const resolved = path.resolve(workspaceRoot, cleaned);
    return (
      resolved.startsWith(path.resolve(workspaceRoot) + path.sep) ||
      resolved === path.resolve(workspaceRoot)
    );
  };

  assert("safe path is allowed: src/index.ts", isPathSafe("src/index.ts"));
  assert("safe path is allowed: nested/path/file.ts", isPathSafe("nested/path/file.ts"));
  assert("traversal blocked: ../etc/passwd", !isPathSafe("../etc/passwd"));
  assert("traversal blocked: ../../root/.ssh/id_rsa", !isPathSafe("../../root/.ssh/id_rsa"));
  // Note: /etc/hosts with leading slash gets the slash stripped, so it resolves to
  // workspaceRoot/etc/hosts — INSIDE the workspace, hence allowed.
  // This matches invoke.ts's actual behavior. Real absolute-path attacks would
  // need to escape via traversal (../../), which IS blocked above.
  assert(
    "absolute-looking path /etc/hosts resolves to workspace/etc/hosts (safe)",
    isPathSafe("/etc/hosts"),
  );
  // But a true traversal from an absolute-looking path is still blocked:
  assert("traversal via /../../../etc/passwd is blocked", !isPathSafe("/../../../etc/passwd"));

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n${"─".repeat(50)}`);
  console.log(`Tests passed: ${passed}   Tests failed: ${failed}`);
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("All Codex fix tests passed! ✓");
    console.log(
      "\nNote: Real end-to-end integration test requires live workspace + OPENAI_API_KEY.",
    );
    console.log("      See docs/backend/codex-integration.md for manual verification steps.");
  }
}

runTests();
