import * as fs from "fs";
import * as path from "path";

import { TestResult, TestRunner } from "@/src/types/test-result";
import { logger } from "@/src/lib/logger";

export function parseTestResult(workspacePath: string, runner: TestRunner): TestResult | null {
  const reportPath = path.join(workspacePath, ".verdict-report.json");

  if (!fs.existsSync(reportPath)) {
    logger.warn("test-result-parser", "No test report found at path", { reportPath });
    return null;
  }

  let rawData = "";
  try {
    rawData = fs.readFileSync(reportPath, "utf-8");
    const parsed = JSON.parse(rawData);

    switch (runner) {
      case "jest":
      case "vitest":
        return parseJestVitestFormat(parsed);
      case "pytest":
        return parsePytestFormat(parsed);
      default:
        throw new Error(`Unsupported test runner parser: ${runner}`);
    }
  } catch (error: unknown) {
    logger.error("test-result-parser", "Failed to parse test result file", {
      error: error.message,
    });
    return null;
  }
}

function parseJestVitestFormat(data: unknown): TestResult {
  const passedCount = data.numPassedTests ?? 0;
  const failedCount = data.numFailedTests ?? 0;
  const failingTestNames: string[] = [];

  if (Array.isArray(data.testResults)) {
    for (const suite of data.testResults) {
      if (Array.isArray(suite.assertionResults)) {
        for (const assertion of suite.assertionResults) {
          if (assertion.status === "failed") {
            failingTestNames.push(assertion.fullName || assertion.title || "Unknown Test");
          }
        }
      }
    }
  }

  // Fallback execution duration
  const startTime = data.startTime ?? 0;
  const durationMs =
    startTime && data.testResults?.[0]?.endTime
      ? data.testResults[data.testResults.length - 1].endTime - startTime
      : 0;

  return {
    passedCount,
    failedCount,
    failingTestNames,
    durationMs,
  };
}

function parsePytestFormat(data: unknown): TestResult {
  const summary = data.summary || {};
  const passedCount = summary.passed ?? 0;
  const failedCount = summary.failed ?? 0;
  const durationMs = (data.duration ?? 0) * 1000; // pytest-json-report usually gives duration in seconds

  const failingTestNames: string[] = [];

  if (Array.isArray(data.tests)) {
    for (const test of data.tests) {
      if (test.outcome === "failed") {
        failingTestNames.push(test.nodeid || "Unknown Test");
      }
    }
  }

  return {
    passedCount,
    failedCount,
    failingTestNames,
    durationMs,
  };
}
