import { test } from "node:test";
import * as assert from "node:assert";
import { tmpdir } from "os";
import * as fs from "fs";
import * as path from "path";

import { execa } from "execa";

import { executePlan } from "../src/lib/sandbox/executor";

test("Sandbox Execution Engine", async (t) => {
  // Setup a temporary workspace
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-sandbox-test-"));
  fs.writeFileSync(path.join(workspacePath, "test.js"), "console.log('hello from JS');");

  await t.test("Trivial known-good script execution", async () => {
    const result = await executePlan(workspacePath, {
      memoryLimitMb: 128,
      commands: [{ command: "node test.js", timeoutMs: 5000 }],
    });

    assert.strictEqual(result.status, "success");
    assert.strictEqual(result.exitCode, 0);
    assert.ok(result.stdoutSummary.includes("hello from JS"));
  });

  await t.test("Memory limit enforcement", async () => {
    // A script that creates a huge array to consume memory quickly
    fs.writeFileSync(
      path.join(workspacePath, "oom.js"),
      `
      const arr = [];
      while(true) {
        arr.push(new Array(10000).fill(1));
      }
    `,
    );

    const result = await executePlan(workspacePath, {
      memoryLimitMb: 16, // Very small limit
      commands: [{ command: "node oom.js", timeoutMs: 10000 }],
    });

    assert.strictEqual(result.status, "failure");
    // Exit code 137 typically indicates OOM kill in Docker
    // But Node may exit with 134 on V8 heap OOM, or 137 if kernel kills it
    assert.ok(result.exitCode !== 0);
  });

  await t.test("Network isolation enforcement", async () => {
    fs.writeFileSync(
      path.join(workspacePath, "network.js"),
      `
      const http = require('http');
      http.get('http://93.184.216.34', (res) => {
        console.log('Connected!');
      }).on('error', (e) => {
        console.error('Network error:', e.message);
        process.exit(1);
      });
    `,
    );

    const result = await executePlan(workspacePath, {
      memoryLimitMb: 128,
      commands: [{ command: "node network.js", timeoutMs: 5000 }],
    });

    // The script should exit with an error because network is unreachable
    assert.strictEqual(result.status, "failure");
    assert.strictEqual(result.exitCode, 1);
    assert.ok(
      result.stderrSummary.includes("ENETUNREACH") ||
        result.stderrSummary.includes("EHOSTUNREACH") ||
        result.stderrSummary.includes("Network error"),
    );
  });

  await t.test("Timeout enforcement", async () => {
    const result = await executePlan(workspacePath, {
      memoryLimitMb: 128,
      commands: [
        { command: "sleep 10", timeoutMs: 1000 }, // only 1 second allowed
      ],
    });

    assert.strictEqual(result.status, "timeout");
    assert.ok(result.exitCode === 143 || result.exitCode === 137);
  });

  await t.test("Unconditional container cleanup", async () => {
    // Check if any verdict-sandbox containers are left dangling
    const { stdout } = await execa(
      "docker",
      ["ps", "-a", "--filter", "name=verdict-sandbox", "--format", "{{.ID}}"],
      { reject: false },
    );
    assert.strictEqual(stdout.trim(), "");
  });
});
