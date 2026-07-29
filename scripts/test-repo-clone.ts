import { test } from "node:test";
import * as assert from "node:assert";

import {
  shallowClone,
  getWorkspacePath,
  cleanupWorkspace,
  __setRepoCloneDepsForTesting,
} from "../src/lib/sandbox/repo-clone";
import { StaleShaError } from "../src/lib/errors";

test("Repo Clone Library", async (t) => {
  await t.test("shallowClone executes exact git commands and returns workspace path", async () => {
    const executedCommands: string[] = [];

    __setRepoCloneDepsForTesting({
      getAppClient: () =>
        ({
          auth: async () => ({ token: "mock-token" }),
        }) as any,
      execAsync: async (cmd: string) => {
        executedCommands.push(cmd);
        if (cmd.includes("git rev-parse HEAD")) {
          return { stdout: "mock-head-sha\n", stderr: "" };
        }
        return { stdout: "", stderr: "" };
      },
    });

    const path = await shallowClone({
      repoFullName: "owner/repo",
      branchName: "main",
      headSha: "mock-head-sha",
      jobId: "job-123",
      installationId: 1,
    });

    assert.strictEqual(path, "/tmp/verdict-workspaces/job-123");

    assert.ok(
      executedCommands[0]?.includes('git clone --depth 1 --no-tags --single-branch -b "main"'),
    );
    assert.ok(
      executedCommands[0]?.includes("https://x-access-token:mock-token@github.com/owner/repo.git"),
    );
    assert.ok(executedCommands[1]?.includes("git fetch --depth 1 origin mock-head-sha"));
    assert.ok(executedCommands[2]?.includes("git checkout mock-head-sha"));
    assert.ok(executedCommands[3]?.includes("git rev-parse HEAD"));
    assert.ok(executedCommands[4]?.includes("git remote remove origin"));
  });

  await t.test(
    "shallowClone cleans up workspace and throws StaleShaError when SHA is missing",
    async () => {
      let rmCalled = false;

      __setRepoCloneDepsForTesting({
        getAppClient: () =>
          ({
            auth: async () => ({ token: "mock-token" }),
          }) as any,
        stat: async () => ({ isDirectory: () => true }) as any,
        rm: async () => {
          rmCalled = true;
        },
        execAsync: async (cmd: string) => {
          if (cmd.includes("git fetch")) {
            throw new Error("fatal: couldn't find remote ref mock-stale-sha");
          }
          return { stdout: "", stderr: "" };
        },
      });

      await assert.rejects(
        shallowClone({
          repoFullName: "owner/repo",
          branchName: "main",
          headSha: "mock-stale-sha",
          jobId: "job-456",
          installationId: 1,
        }),
        (err) => err instanceof StaleShaError,
      );

      assert.strictEqual(rmCalled, true, "Workspace should be cleaned up on failure");
    },
  );

  await t.test("cleanupWorkspace ignores ENOENT", async () => {
    let rmCalled = false;
    __setRepoCloneDepsForTesting({
      stat: async () => {
        const err: any = new Error("Not found");
        err.code = "ENOENT";
        throw err;
      },
      rm: async () => {
        rmCalled = true;
      },
    });

    await cleanupWorkspace("job-789");
    assert.strictEqual(rmCalled, false, "rm should not be called if directory doesn't exist");
  });
});
