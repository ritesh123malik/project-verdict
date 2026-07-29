import fs from "fs";
import path from "path";

import { describe, it, expect } from "vitest";

describe("Focused Diagrams", () => {
  it("should check for existence of diagram directories", () => {
    const docsPath = path.resolve(__dirname, "../../docs");
    expect(fs.existsSync(docsPath)).toBe(true);
  });
});
