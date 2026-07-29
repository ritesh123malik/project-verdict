import * as fs from "fs";
import * as path from "path";

import { TestRunner } from "@/src/types/test-result";

export function detectTestRunner(workspacePath: string): TestRunner {
  // Check for configuration files first
  if (
    fs.existsSync(path.join(workspacePath, "jest.config.js")) ||
    fs.existsSync(path.join(workspacePath, "jest.config.ts")) ||
    fs.existsSync(path.join(workspacePath, "jest.config.mjs"))
  ) {
    return "jest";
  }

  if (
    fs.existsSync(path.join(workspacePath, "vitest.config.ts")) ||
    fs.existsSync(path.join(workspacePath, "vitest.config.js")) ||
    fs.existsSync(path.join(workspacePath, "vitest.config.mjs"))
  ) {
    return "vitest";
  }

  if (
    fs.existsSync(path.join(workspacePath, "pytest.ini")) ||
    fs.existsSync(path.join(workspacePath, "conftest.py"))
  ) {
    return "pytest";
  }

  // Fallback to checking package.json dependencies/scripts
  const pkgJsonPath = path.join(workspacePath, "package.json");
  if (fs.existsSync(pkgJsonPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf-8"));
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };

      if (allDeps["jest"]) return "jest";
      if (allDeps["vitest"]) return "vitest";

      const scripts = pkg.scripts || {};
      for (const cmd of Object.values(scripts) as string[]) {
        if (cmd.includes("jest")) return "jest";
        if (cmd.includes("vitest")) return "vitest";
      }
    } catch (e) {
      // Ignore parse errors, just move on
    }
  }

  // Fallback to checking python requirements
  const reqPath = path.join(workspacePath, "requirements.txt");
  if (fs.existsSync(reqPath)) {
    const reqs = fs.readFileSync(reqPath, "utf-8");
    if (reqs.includes("pytest")) return "pytest";
  }

  return null;
}

export function buildTestCommand(
  runner: TestRunner,
  target?: string,
  withCoverage: boolean = false,
): string {
  // If target is undefined, we assume it's running the whole suite.
  // Note: we inject flags to ensure machine readable JSON output is saved to .verdict-report.json
  const safeTarget = target ? ` "${target}"` : "";

  switch (runner) {
    case "jest":
      return `npx --no-install jest${safeTarget} --json --outputFile=.verdict-report.json${withCoverage ? " --coverage --coverageReporters=json-summary" : ""}`;
    case "vitest":
      // --run is required because vitest defaults to watch mode
      return `npx --no-install vitest run${safeTarget} --reporter=json --outputFile=.verdict-report.json${withCoverage ? " --coverage.enabled=true --coverage.reporter=json-summary" : ""}`;
    case "pytest":
      return `python3 -m pytest${safeTarget} --json-report --json-report-file=.verdict-report.json${withCoverage ? " --cov --cov-report=json" : ""}`;
    default:
      throw new Error(`Unsupported test runner: ${runner}`);
  }
}
