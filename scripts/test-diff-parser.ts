import { test } from "node:test";
import * as assert from "node:assert";

import { fetchAndParseDiff } from "../src/lib/github/diff-parser";
import { DiffTooLargeError, ExternalServiceError, MalformedDiffError } from "../src/lib/errors";

const validDiff = `
diff --git a/src/index.ts b/src/index.ts
index e69de29..d95f3ad 100644
--- a/src/index.ts
+++ b/src/index.ts
@@ -1,3 +1,4 @@
 function hello() {
-  return "hello"
+  return "world"
+  // test
 }
diff --git a/new_file.txt b/new_file.txt
new file mode 100644
index 0000000..e69de29
diff --git a/old_file.txt b/old_file.txt
deleted file mode 100644
index e69de29..0000000
diff --git a/a.txt b/b.txt
similarity index 100%
rename from a.txt
rename to b.txt
diff --git a/img.png b/img.png
new file mode 100644
index 0000000..e69de29
Binary files a/img.png and b/img.png differ
`;

test("Diff Parser mapping and error handling", async (t) => {
  const mockOctokit = {
    rest: {
      pulls: {
        get: async () => ({
          data: validDiff,
        }),
      },
    },
  } as any;

  await t.test("Successfully parses all file statuses correctly", async () => {
    const result = await fetchAndParseDiff(mockOctokit, "owner", "repo", 123);

    assert.strictEqual(result.length, 5);

    // 1. Modified file
    assert.strictEqual(result[0]!.path, "src/index.ts");
    assert.strictEqual(result[0]!.status, "modified");
    assert.strictEqual(result[0]!.additions, 2);
    assert.strictEqual(result[0]!.deletions, 1);
    assert.strictEqual(result[0]!.hunks.length, 1);

    // 2. Added file
    assert.strictEqual(result[1]!.path, "new_file.txt");
    assert.strictEqual(result[1]!.status, "added");

    // 3. Deleted file
    assert.strictEqual(result[2]!.path, "old_file.txt");
    assert.strictEqual(result[2]!.status, "deleted");

    // 4. Renamed file
    assert.strictEqual(result[3]!.path, "b.txt");
    assert.strictEqual(result[3]!.previousPath, "a.txt");
    assert.strictEqual(result[3]!.status, "renamed");

    // 5. Binary file
    assert.strictEqual(result[4]!.path, "img.png");
    assert.strictEqual(result[4]!.status, "binary");
  });

  await t.test("Traps huge diff appropriately", async () => {
    // 3.1 MB string
    const hugeDiff = Buffer.alloc(3.1 * 1024 * 1024, "a").toString("utf8");
    const hugeOctokit = {
      rest: { pulls: { get: async () => ({ data: hugeDiff }) } },
    } as any;

    await assert.rejects(
      async () => await fetchAndParseDiff(hugeOctokit, "owner", "repo", 123),
      (err) => {
        assert.ok(err instanceof DiffTooLargeError);
        return true;
      },
    );
  });

  await t.test("Traps 404 access denied properly", async () => {
    const notFoundOctokit = {
      rest: {
        pulls: {
          get: async () => {
            const err = new Error("Not found") as any;
            err.status = 404;
            throw err;
          },
        },
      },
    } as any;

    await assert.rejects(
      async () => await fetchAndParseDiff(notFoundOctokit, "owner", "repo", 123),
      (err) => {
        assert.ok(err instanceof ExternalServiceError);
        assert.match(err.message, /Access denied or repository not found/i);
        return true;
      },
    );
  });
});
