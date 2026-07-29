import fs from "fs";
import path from "path";

import { describe, it, expect } from "vitest";

describe("Architecture Diagram", () => {
  it("should check if DESIGN.md exists and has content", () => {
    const designPath = path.resolve(__dirname, "../../DESIGN.md");
    expect(fs.existsSync(designPath)).toBe(true);
    const content = fs.readFileSync(designPath, "utf-8");
    expect(content.length).toBeGreaterThan(100);
  });
});
