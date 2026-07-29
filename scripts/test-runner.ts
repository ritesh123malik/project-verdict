import { test, mock } from "node:test";
import * as assert from "node:assert";
import * as fs from "fs";
import * as path from "path";
import { tmpdir } from "os";

import { detectTestRunner, buildTestCommand } from "../src/lib/sandbox/test-runner-detector";
import { parseTestResult } from "../src/lib/sandbox/test-result-parser";

test("Test Runner Detector - Jest", () => {
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-test-jest-"));
  fs.writeFileSync(path.join(workspacePath, "jest.config.js"), "module.exports = {}");

  const runner = detectTestRunner(workspacePath);
  assert.strictEqual(runner, "jest");

  const command = buildTestCommand(runner, "src/math.test.ts");
  assert.strictEqual(
    command,
    'npx --no-install jest "src/math.test.ts" --json --outputFile=.verdict-report.json',
  );
});

test("Test Runner Detector - Vitest", () => {
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-test-vitest-"));
  fs.writeFileSync(path.join(workspacePath, "vitest.config.ts"), "export default {}");

  const runner = detectTestRunner(workspacePath);
  assert.strictEqual(runner, "vitest");
});

test("Test Runner Detector - Pytest", () => {
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-test-pytest-"));
  fs.writeFileSync(path.join(workspacePath, "pytest.ini"), "[pytest]");

  const runner = detectTestRunner(workspacePath);
  assert.strictEqual(runner, "pytest");

  const command = buildTestCommand(runner);
  assert.strictEqual(
    command,
    "python3 -m pytest --json-report --json-report-file=.verdict-report.json",
  );
});

test("Test Runner Detector - No Runner", () => {
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-test-none-"));

  const runner = detectTestRunner(workspacePath);
  assert.strictEqual(runner, null);
});

test("Test Result Parser - Jest output", () => {
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-test-parser-jest-"));
  const jestOutput = {
    numFailedTests: 1,
    numPassedTests: 2,
    testResults: [
      {
        assertionResults: [
          { status: "passed", fullName: "test1" },
          { status: "failed", fullName: "test2 fails" },
        ],
      },
    ],
  };

  fs.writeFileSync(path.join(workspacePath, ".verdict-report.json"), JSON.stringify(jestOutput));

  const result = parseTestResult(workspacePath, "jest");
  assert.ok(result);
  assert.strictEqual(result.passedCount, 2);
  assert.strictEqual(result.failedCount, 1);
  assert.deepStrictEqual(result.failingTestNames, ["test2 fails"]);
});

test("Test Result Parser - Pytest output", () => {
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-test-parser-pytest-"));
  const pytestOutput = {
    summary: { passed: 5, failed: 2 },
    duration: 1.5,
    tests: [
      { nodeid: "test_foo.py::test_1", outcome: "passed" },
      { nodeid: "test_foo.py::test_2", outcome: "failed" },
      { nodeid: "test_bar.py::test_3", outcome: "failed" },
    ],
  };

  fs.writeFileSync(path.join(workspacePath, ".verdict-report.json"), JSON.stringify(pytestOutput));

  const result = parseTestResult(workspacePath, "pytest");
  assert.ok(result);
  assert.strictEqual(result.passedCount, 5);
  assert.strictEqual(result.failedCount, 2);
  assert.strictEqual(result.durationMs, 1500);
  assert.deepStrictEqual(result.failingTestNames, ["test_foo.py::test_2", "test_bar.py::test_3"]);
});
