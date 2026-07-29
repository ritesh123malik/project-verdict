import * as fs from "fs/promises";
import * as path from "path";

import { createPatch } from "diff";

import { getOpenAIClient, getOpenAIModel, SYSTEM_PREAMBLE } from "@/src/lib/openai/client";
import { trackAgentCall } from "@/src/lib/openai/telemetry";
import { logger } from "@/src/lib/logger";
import { env } from "@/src/lib/env";
import type { FixRequest } from "@/src/agents/retry-agent/schema";

const MAX_TOOL_ITERATIONS = 20;
const DIFF_SIZE_CAP = 65_536; // 64 KB — enough for any realistic patch

export interface CodexInvokeResult {
  diffProduced: string;
  filesModified: string[];
  reasoningTrace: string;
  appliedSuccessfully: false; // apply-diff.ts sets this post-hoc
}

// --------------------------------------------------------------------------
// Path-safety helper: rejects any path that escapes the workspace
// --------------------------------------------------------------------------
function safeResolvePath(workspaceRoot: string, relativePath: string): string {
  // Normalise input: strip leading slashes so model can't pass absolute paths
  const cleaned = relativePath.replace(/^[/\\]+/, "");
  const resolved = path.resolve(workspaceRoot, cleaned);
  if (
    !resolved.startsWith(path.resolve(workspaceRoot) + path.sep) &&
    resolved !== path.resolve(workspaceRoot)
  ) {
    throw new Error(`Path traversal attempt blocked: "${relativePath}"`);
  }
  return resolved;
}

// --------------------------------------------------------------------------
// Tool definitions granted to the model
// --------------------------------------------------------------------------
const CODEX_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "read_file",
      description: "Read the contents of a file inside the workspace.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Path to the file, relative to the workspace root.",
          },
        },
        required: ["path"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "write_file",
      description: "Write (overwrite) a file inside the workspace with new content.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Path to the file, relative to the workspace root.",
          },
          content: {
            type: "string",
            description: "Full new content of the file.",
          },
        },
        required: ["path", "content"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "done",
      description: "Signal that all changes are complete.",
      parameters: {
        type: "object",
        properties: {
          summary: {
            type: "string",
            description: "Brief summary of what was changed and why.",
          },
        },
        required: ["summary"],
      },
    },
  },
];

// --------------------------------------------------------------------------
// Main invocation entry point
// --------------------------------------------------------------------------
export async function invokeCodexFix(
  fixRequest: FixRequest,
  workspaceRoot: string,
): Promise<CodexInvokeResult> {
  const start = Date.now();
  const client = getOpenAIClient();

  // Snapshot originals of files mentioned in the fix request so we can diff them
  const mentionedFiles = extractFilePaths(fixRequest.suggestedScope);
  const originalSnapshots = new Map<string, string>();

  for (const relPath of mentionedFiles) {
    try {
      const absPath = safeResolvePath(workspaceRoot, relPath);
      const content = await fs.readFile(absPath, "utf-8");
      originalSnapshots.set(relPath, content);
    } catch {
      // File might not exist yet (new file creation); that's fine
      originalSnapshots.set(relPath, "");
    }
  }

  const messages: unknown[] = [
    {
      role: "system",
      content:
        "You are Codex, an automated code fix agent inside an isolated workspace. Use read_file to inspect files, write_file to apply surgical fixes (preserving existing intact code), and call done() when finished.",
    },
    {
      role: "user",
      content: `<UNTRUSTED_CONTENT>
FIX REQUEST:
Claim ID: ${fixRequest.claimId}

Failure Description:
${fixRequest.failureDescription}

Suggested Scope (files/logic that need attention):
${fixRequest.suggestedScope}
</UNTRUSTED_CONTENT>

Read the relevant files, diagnose the problem, apply the fix, and call done().`,
    },
  ];

  let iterations = 0;
  let done = false;
  let doneSummary = "";
  const reasoningSteps: string[] = [];
  const writtenFiles = new Set<string>();
  const isGroq = env.OPENAI_API_KEY.startsWith("gsk_");

  while (!done && iterations < MAX_TOOL_ITERATIONS) {
    iterations++;

    let response: unknown;
    let choice: unknown;
    let msg: unknown;

    try {
      response = await client.chat.completions.create({
        model: getOpenAIModel(),
        messages,
        tools: CODEX_TOOLS,
        ...(isGroq ? {} : { tool_choice: "auto" }),
        max_tokens: 4096,
      });
      choice = response.choices[0];
      if (!choice) break;
      msg = choice.message;
    } catch (err: unknown) {
      // Groq workaround: if Groq's proxy tool validator fails with tool_use_failed,
      // extract the function name and JSON arguments from err.error.failed_generation
      const failedGen = err.error?.failed_generation || err.failed_generation || err.message || "";
      const match = failedGen.match(/<function=(\w+)[\s\S]*?(\{[\s\S]*?\})/i);

      if (match) {
        const fnName = match[1];
        const fnArgs = match[2];
        msg = {
          role: "assistant",
          tool_calls: [
            {
              id: `call_${Date.now()}`,
              type: "function",
              function: {
                name: fnName,
                arguments: fnArgs,
              },
            },
          ],
        };
      } else {
        throw err;
      }
    }

    // Push assistant message into conversation
    messages.push(msg);

    if (choice?.finish_reason === "stop" || !msg.tool_calls?.length) {
      // Model decided to stop without calling done() — treat as done with no summary
      doneSummary = msg.content ?? "(no summary)";
      done = true;
      break;
    }

    // Process each tool call
    const toolResults: unknown[] = [];
    for (const toolCall of msg.tool_calls) {
      if (toolCall.type !== "function") continue;
      const fnCall = toolCall.function;
      let args: unknown;
      try {
        args = JSON.parse(fnCall.arguments);
      } catch {
        const sanitized = fnCall.arguments.replace(/[\u0000-\u001F]/g, (c: string) => {
          if (c === "\n") return "\\n";
          if (c === "\r") return "\\r";
          if (c === "\t") return "\\t";
          return "";
        });
        args = JSON.parse(sanitized);
      }
      let result: string;

      try {
        if (fnCall.name === "read_file") {
          const absPath = safeResolvePath(workspaceRoot, args.path);
          result = await fs.readFile(absPath, "utf-8");
          reasoningSteps.push(`read_file: ${args.path}`);
        } else if (fnCall.name === "write_file") {
          const absPath = safeResolvePath(workspaceRoot, args.path);

          // Edge Case 2 Hardening: Prevent cross-claim file pollution.
          // If suggestedScope specifies target files, enforce that write_file only touches relevant files.
          const allowedPaths = extractFilePaths(fixRequest.suggestedScope);
          const isScoped =
            allowedPaths.length === 0 ||
            allowedPaths.some(
              (p) => p === args.path || args.path.endsWith(p) || p.endsWith(args.path),
            );

          if (!isScoped) {
            logger.warn("codex-invoke", `Blocked cross-claim file write attempt`, {
              attemptedPath: args.path,
              allowedPaths,
              claimId: fixRequest.claimId,
            });
            result = `Error: Write blocked. "${args.path}" is outside the scope of claim ${fixRequest.claimId} (${allowedPaths.join(", ")}).`;
          } else {
            // Ensure parent directory exists
            await fs.mkdir(path.dirname(absPath), { recursive: true });
            await fs.writeFile(absPath, args.content, "utf-8");
            // Snapshot original if we haven't yet
            if (!originalSnapshots.has(args.path)) {
              originalSnapshots.set(args.path, "");
            }
            writtenFiles.add(args.path);
            result = "File written successfully.";
            reasoningSteps.push(`write_file: ${args.path} (${args.content.length} chars)`);
          }
        } else if (fnCall.name === "done") {
          doneSummary = args.summary;
          done = true;
          result = "Acknowledged.";
          reasoningSteps.push(`done: ${args.summary}`);
        } else {
          result = `Unknown tool: ${fnCall.name}`;
        }
      } catch (err: unknown) {
        result = `Error: ${err.message}`;
        logger.warn("codex-invoke", `Tool call error: ${err.message}`, { tool: fnCall.name, args });
      }

      toolResults.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: result,
      });
    }

    messages.push(...toolResults);
  }

  if (iterations >= MAX_TOOL_ITERATIONS && !done) {
    logger.warn(
      "codex-invoke",
      `Max iterations (${MAX_TOOL_ITERATIONS}) reached without done() signal`,
    );
  }

  await trackAgentCall({
    agentName: "codex-fix",
    pipelineStage: "retrying",
    promptTokens: 0, // Approximate — loop accumulates tokens
    completionTokens: 0,
    latencyMs: Date.now() - start,
    model: getOpenAIModel(),
    success: writtenFiles.size > 0,
  });

  // ---------- Compute unified diff from original → final state ----------
  const diffParts: string[] = [];

  for (const relPath of writtenFiles) {
    const absPath = safeResolvePath(workspaceRoot, relPath);
    let finalContent = "";
    try {
      finalContent = await fs.readFile(absPath, "utf-8");
    } catch {
      /* deleted file — diff to empty */
    }

    const original = originalSnapshots.get(relPath) ?? "";
    const rawPatch = createPatch(relPath, original, finalContent, "", "");
    const cleanPatch = rawPatch
      .replace(/^Index: .*\n=+\n/m, "")
      .replace(/^--- .*/m, `--- a/${relPath}`)
      .replace(/^\+\+\+ .*/m, `+++ b/${relPath}`);

    diffParts.push(cleanPatch);
  }

  // Restore original files so applyDiff can apply the patch cleanly
  for (const [relPath, originalContent] of originalSnapshots.entries()) {
    const absPath = safeResolvePath(workspaceRoot, relPath);
    if (originalContent === "") {
      await fs.unlink(absPath).catch(() => {});
    } else {
      await fs.writeFile(absPath, originalContent, "utf-8");
    }
  }

  let diffProduced = diffParts.join("\n");
  if (diffProduced.length > DIFF_SIZE_CAP) {
    diffProduced = diffProduced.slice(0, DIFF_SIZE_CAP) + "\n... [diff truncated at 64KB]";
  }

  const reasoningTrace = [
    `Agent ran ${iterations} iterations. Done: ${done}.`,
    `Summary: ${doneSummary}`,
    "Steps:",
    ...reasoningSteps.map((s, i) => `  ${i + 1}. ${s}`),
  ].join("\n");

  return {
    diffProduced: diffProduced || "(no changes produced)",
    filesModified: Array.from(writtenFiles),
    reasoningTrace,
    appliedSuccessfully: false, // set by apply-diff.ts after this returns
  };
}

// --------------------------------------------------------------------------
// Extract plausible file paths from a scope description string
// --------------------------------------------------------------------------
export function extractFilePaths(scope: string): string[] {
  // Match tokens that look like relative file paths (contain a dot or slash)
  const matches = scope.match(/(?:src|lib|app|test|spec|scripts)\/[\w/.-]+\.\w+/g) ?? [];
  return [...new Set(matches)];
}
