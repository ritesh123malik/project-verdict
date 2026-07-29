import fs from "fs";
import path from "path";

import { describe, it, expect } from "vitest";

describe("Entity Relationship", () => {
  it("should have a schema file with PullRequest and Verdict models", () => {
    const schemaPath = path.resolve(__dirname, "../../prisma/schema.prisma");
    const content = fs.readFileSync(schemaPath, "utf-8");
    expect(content).toContain("model PullRequest {");
    expect(content).toContain("model Verdict {");
  });
});
