import { fetchAndParseDiff } from "../../src/lib/github/diff-parser";
import { DiffTooLargeError } from "../../src/lib/errors";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function run() {
  console.log("=== Running Unit Test: Diff Parser ===");

  const sampleDiff = `diff --git a/src/index.ts b/src/index.ts
new file mode 100644
index 0000000..e69de29
--- /dev/null
+++ b/src/index.ts
@@ -0,0 +1,3 @@
+export function add(a: number, b: number) {
+  return a + b;
+}
`;

  const mockOctokit = {
    rest: {
      pulls: {
        get: async () => ({ data: sampleDiff }),
      },
    },
  } as any;

  const result = await fetchAndParseDiff(mockOctokit, "owner", "repo", 1);
  assert(result.length === 1, "parsed 1 file");
  assert(result[0].path === "src/index.ts", "correct file path");
  assert(result[0].status === "added", "correct file status");

  // Test size limit exception
  const hugeDiff = "a".repeat(3.5 * 1024 * 1024);
  const mockOctokitHuge = {
    rest: {
      pulls: {
        get: async () => ({ data: hugeDiff }),
      },
    },
  } as any;

  try {
    await fetchAndParseDiff(mockOctokitHuge, "owner", "repo", 1);
    assert(false, "should have thrown DiffTooLargeError");
  } catch (err: unknown) {
    assert(err instanceof DiffTooLargeError, "threw DiffTooLargeError");
  }

  console.log("✓ All Diff Parser unit tests passed!");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
