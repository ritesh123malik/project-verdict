import fs from "fs";
import path from "path";

import { describe, it, expect } from "vitest";

describe("Seed Data Provenance", () => {
  it("should have a seed script", () => {
    const scriptPath = path.resolve(__dirname, "../../scripts/seed-judge-demo-data.ts");
    expect(fs.existsSync(scriptPath)).toBe(true);
  });
});
