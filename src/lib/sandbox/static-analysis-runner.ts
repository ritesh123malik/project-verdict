import * as fs from "fs";
import * as path from "path";

import {
  StaticAnalysisRunner,
  StaticAnalysisResult,
  StaticAnalysisIssue,
} from "@/src/types/static-analysis";
import { logger } from "@/src/lib/logger";

export function detectStaticAnalysisRunner(workspacePath: string): StaticAnalysisRunner {
  const hasEslint =
    fs.existsSync(path.join(workspacePath, ".eslintrc")) ||
    fs.existsSync(path.join(workspacePath, ".eslintrc.js")) ||
    fs.existsSync(path.join(workspacePath, ".eslintrc.json")) ||
    fs.existsSync(path.join(workspacePath, "eslint.config.js")) ||
    fs.existsSync(path.join(workspacePath, "eslint.config.mjs"));

  if (hasEslint) return "eslint";

  const hasFlake8 =
    fs.existsSync(path.join(workspacePath, ".flake8")) ||
    fs.existsSync(path.join(workspacePath, "setup.cfg"));

  if (hasFlake8) return "flake8";

  // Fallback to checking package.json / requirements.txt
  const pkgJsonPath = path.join(workspacePath, "package.json");
  if (fs.existsSync(pkgJsonPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf-8"));
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (allDeps["eslint"]) return "eslint";
    } catch (e) {}
  }

  const reqPath = path.join(workspacePath, "requirements.txt");
  if (fs.existsSync(reqPath)) {
    const reqs = fs.readFileSync(reqPath, "utf-8");
    if (reqs.includes("flake8")) return "flake8";
  }

  return null;
}

export function buildStaticAnalysisCommand(runner: StaticAnalysisRunner, target?: string): string {
  const safeTarget = target ? ` "${target}"` : " .";
  switch (runner) {
    case "eslint":
      return `npx --no-install eslint${safeTarget} -f json -o .verdict-lint-report.json`;
    case "flake8":
      return `python3 -m flake8${safeTarget} --format=json --output-file=.verdict-lint-report.json`;
    default:
      throw new Error(`Unsupported static analysis runner: ${runner}`);
  }
}

export function parseStaticAnalysisResult(
  workspacePath: string,
  runner: StaticAnalysisRunner,
): StaticAnalysisResult | null {
  const reportPath = path.join(workspacePath, ".verdict-lint-report.json");

  if (!fs.existsSync(reportPath)) {
    logger.warn("static-analysis", "No lint report found", { reportPath });
    return null;
  }

  try {
    const rawData = fs.readFileSync(reportPath, "utf-8");
    const parsed = JSON.parse(rawData);

    let errorCount = 0;
    let warningCount = 0;
    const issues: StaticAnalysisIssue[] = [];

    if (runner === "eslint") {
      for (const fileResult of parsed) {
        errorCount += fileResult.errorCount || 0;
        warningCount += fileResult.warningCount || 0;
        const relativePath = path.relative(workspacePath, fileResult.filePath);

        for (const msg of fileResult.messages) {
          issues.push({
            file: relativePath,
            line: msg.line || 0,
            rule: msg.ruleId || "unknown",
            severity: msg.severity === 2 ? "error" : "warning",
          });
        }
      }
    } else if (runner === "flake8") {
      // flake8-json format: { "file_path": [ { line_number, code, text } ] }
      for (const [filePath, fileIssues] of Object.entries(parsed)) {
        const relativePath = path.relative(workspacePath, filePath);
        const items = fileIssues as any[];

        for (const msg of items) {
          errorCount += 1;
          issues.push({
            file: relativePath,
            line: msg.line_number || 0,
            rule: msg.code || "unknown",
            severity: "error",
          });
        }
      }
    }

    return { errorCount, warningCount, issues };
  } catch (error: unknown) {
    logger.error("static-analysis", "Failed to parse lint report", { error: error.message });
    return null;
  }
}
