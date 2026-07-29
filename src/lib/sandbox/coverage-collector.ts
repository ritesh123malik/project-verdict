import * as fs from "fs";
import * as path from "path";

import { CoverageResult } from "@/src/types/coverage";
import { TestRunner } from "@/src/types/test-result";
import { logger } from "@/src/lib/logger";

export function parseCoverageResult(
  workspacePath: string,
  runner: TestRunner,
): CoverageResult | null {
  try {
    if (runner === "jest" || runner === "vitest") {
      const summaryPath = path.join(workspacePath, "coverage", "coverage-summary.json");
      if (!fs.existsSync(summaryPath)) {
        logger.warn("coverage-collector", "No coverage-summary.json found", { summaryPath });
        return null;
      }
      const data = JSON.parse(fs.readFileSync(summaryPath, "utf-8"));
      const filesCovered: string[] = [];
      const percentageByFile: Record<string, number> = {};

      for (const [key, value] of Object.entries(data)) {
        if (key === "total") continue;

        const relativePath = path.relative(workspacePath, key);
        filesCovered.push(relativePath);

        // Use statements or lines
        const fileData = value as any;
        const pct = fileData.statements?.pct ?? fileData.lines?.pct ?? 0;
        percentageByFile[relativePath] = pct;
      }

      return { filesCovered, percentageByFile };
    } else if (runner === "pytest") {
      const covPath = path.join(workspacePath, "coverage.json");
      if (!fs.existsSync(covPath)) {
        logger.warn("coverage-collector", "No coverage.json found", { covPath });
        return null;
      }

      const data = JSON.parse(fs.readFileSync(covPath, "utf-8"));
      const filesCovered: string[] = [];
      const percentageByFile: Record<string, number> = {};

      const files = data.files || {};
      for (const [key, value] of Object.entries(files)) {
        filesCovered.push(key);

        const fileData = value as any;
        percentageByFile[key] = fileData.summary?.percent_covered ?? 0;
      }

      return { filesCovered, percentageByFile };
    }
  } catch (error: unknown) {
    logger.error("coverage-collector", "Failed to parse coverage", { error: error.message });
    return null;
  }

  return null;
}
