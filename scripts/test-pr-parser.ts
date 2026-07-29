import { test } from "node:test";
import * as assert from "node:assert";

import { fetchAndParsePullRequest } from "../src/lib/github/pr-parser";
import { ExternalServiceError } from "../src/lib/errors";

test("PR Parser mapping and error handling", async (t) => {
  // Mock Octokit instance
  const mockOctokit = {
    rest: {
      pulls: {
        get: async () => ({
          data: {
            number: 123,
            title: "Test PR",
            body: "PR body content",
            user: { login: "testuser" },
            head: { sha: "headsha123" },
            base: { sha: "basesha456" },
          },
        }),
        listCommits: async () => ({
          data: [{ commit: { message: "First commit" } }, { commit: { message: "Second commit" } }],
        }),
        listFiles: async () => ({
          data: [{ filename: "src/index.ts" }, { filename: "package.json" }],
        }),
      },
    },
  } as any;

  await t.test("Successfully parses a PR into ParsedPullRequest", async () => {
    const result = await fetchAndParsePullRequest(mockOctokit, "owner", "repo", 123);

    assert.strictEqual(result.repoOwner, "owner");
    assert.strictEqual(result.repoName, "repo");
    assert.strictEqual(result.number, 123);
    assert.strictEqual(result.title, "Test PR");
    assert.strictEqual(result.body, "PR body content");
    assert.strictEqual(result.authorLogin, "testuser");
    assert.strictEqual(result.headSha, "headsha123");
    assert.strictEqual(result.baseSha, "basesha456");

    assert.deepStrictEqual(result.commitMessages, ["First commit", "Second commit"]);
    assert.deepStrictEqual(result.filesChanged, ["src/index.ts", "package.json"]);
  });

  await t.test("Traps rate limit errors properly", async () => {
    const rateLimitOctokit = {
      rest: {
        pulls: {
          get: async () => {
            const err = new Error("Rate limit exceeded") as any;
            err.status = 403;
            err.response = {
              headers: {
                "x-ratelimit-remaining": "0",
                "x-ratelimit-reset": "1234567890",
              },
            };
            throw err;
          },
        },
      },
    } as any;

    await assert.rejects(
      async () => await fetchAndParsePullRequest(rateLimitOctokit, "owner", "repo", 123),
      (err) => {
        assert.ok(err instanceof ExternalServiceError);
        assert.match(err.message, /rate limit exceeded/i);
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
      async () => await fetchAndParsePullRequest(notFoundOctokit, "owner", "repo", 123),
      (err) => {
        assert.ok(err instanceof ExternalServiceError);
        assert.match(err.message, /Access denied or repository not found/i);
        return true;
      },
    );
  });
});
