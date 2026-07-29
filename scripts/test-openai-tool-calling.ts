import { test } from "node:test";
import * as assert from "node:assert";

import { callWithTools } from "../src/lib/openai/tool-call";
import { __setOpenAIClientForTesting, SYSTEM_PREAMBLE } from "../src/lib/openai/client";
import { registry } from "../src/lib/openai/tools/registry";
import * as telemetry from "../src/lib/openai/telemetry";
import * as audit from "../src/lib/openai/tools/audit-log";
import { Tool } from "../src/lib/openai/tools/types";

// Mock the telemetry
telemetry.__setTrackAgentCallForTesting(async () => {});

// Mock the audit log
let auditedCalls: audit.ToolCallAuditData[] = [];
audit.__setAuditToolCallForTesting(async (data) => {
  auditedCalls.push(data);
});

// Register a test tool
const mockWeatherTool: Tool = {
  name: "get_weather",
  definition: {
    type: "function",
    function: {
      name: "get_weather",
      description: "Gets the weather",
      parameters: {
        type: "object",
        properties: { location: { type: "string" } },
        required: ["location"],
      },
    },
  },
  execute: async (args: any) => {
    if (args.location === "invalid") throw new Error("Invalid location");
    return { temp: 72, condition: "sunny" };
  },
};

try {
  registry.register(mockWeatherTool);
} catch (e) {
  // Ignore if already registered in watch mode
}

test("OpenAI Tool Calling Framework", async (t) => {
  t.beforeEach(() => {
    auditedCalls = [];
  });

  await t.test("Rejects unallowed tools", async () => {
    assert.throws(() => {
      registry.getAllowedTools(["some_unregistered_tool"]);
    }, /Security Exception/);
  });

  await t.test("Validates and runs tools, auditing success", async () => {
    let callCount = 0;
    const mockClient = {
      chat: {
        completions: {
          create: async (params: any) => {
            callCount++;
            if (callCount === 1) {
              // Propose a tool call
              return {
                usage: { prompt_tokens: 10, completion_tokens: 10 },
                choices: [
                  {
                    message: {
                      role: "assistant",
                      content: null,
                      tool_calls: [
                        {
                          id: "call_123",
                          type: "function",
                          function: {
                            name: "get_weather",
                            arguments: JSON.stringify({ location: "London" }),
                          },
                        },
                      ],
                    },
                  },
                ],
              };
            } else {
              // Final answer
              return {
                usage: { prompt_tokens: 20, completion_tokens: 10 },
                choices: [
                  {
                    message: {
                      role: "assistant",
                      content: "The weather in London is 72 and sunny.",
                    },
                  },
                ],
              };
            }
          },
        },
      },
    } as any;

    __setOpenAIClientForTesting(mockClient);

    const response = await callWithTools(
      [{ role: "user", content: "What is the weather in London?" }],
      ["get_weather"],
      { agentName: "test-agent", pipelineStage: "test" },
    );

    assert.strictEqual(response.content, "The weather in London is 72 and sunny.");

    assert.strictEqual(auditedCalls.length, 1);
    assert.strictEqual(auditedCalls[0]!.toolName, "get_weather");
    assert.deepStrictEqual(auditedCalls[0]!.arguments, { location: "London" });
    assert.deepStrictEqual(auditedCalls[0]!.result, { temp: 72, condition: "sunny" });
  });

  await t.test("Audits tool execution failures", async () => {
    let callCount = 0;
    const mockClient = {
      chat: {
        completions: {
          create: async (params: any) => {
            callCount++;
            if (callCount === 1) {
              return {
                usage: { prompt_tokens: 10, completion_tokens: 10 },
                choices: [
                  {
                    message: {
                      role: "assistant",
                      content: null,
                      tool_calls: [
                        {
                          id: "call_456",
                          type: "function",
                          function: {
                            name: "get_weather",
                            arguments: JSON.stringify({ location: "invalid" }),
                          },
                        },
                      ],
                    },
                  },
                ],
              };
            } else {
              return {
                usage: { prompt_tokens: 20, completion_tokens: 10 },
                choices: [
                  {
                    message: {
                      role: "assistant",
                      content: "I could not get the weather for that location.",
                    },
                  },
                ],
              };
            }
          },
        },
      },
    } as any;

    __setOpenAIClientForTesting(mockClient);

    await callWithTools(
      [{ role: "user", content: "What is the weather in invalid?" }],
      ["get_weather"],
      { agentName: "test-agent", pipelineStage: "test" },
    );

    assert.strictEqual(auditedCalls.length, 1);
    assert.strictEqual(auditedCalls[0]!.toolName, "get_weather");
    assert.strictEqual(auditedCalls[0]!.result.error, "Invalid location");
  });

  await t.test("Terminates runaway loops", async () => {
    const mockClient = {
      chat: {
        completions: {
          create: async (params: any) => {
            // Always propose a tool call, never returning a final answer
            return {
              usage: { prompt_tokens: 10, completion_tokens: 10 },
              choices: [
                {
                  message: {
                    role: "assistant",
                    content: null,
                    tool_calls: [
                      {
                        id: "call_loop",
                        type: "function",
                        function: {
                          name: "get_weather",
                          arguments: JSON.stringify({ location: "LoopCity" }),
                        },
                      },
                    ],
                  },
                },
              ],
            };
          },
        },
      },
    } as any;

    __setOpenAIClientForTesting(mockClient);

    await assert.rejects(
      callWithTools([{ role: "user", content: "Start loop" }], ["get_weather"], {
        agentName: "test-agent",
        pipelineStage: "test",
      }),
      /Tool calling loop exceeded MAX_ROUNDS/,
    );

    // Audited exactly 5 times (MAX_ROUNDS)
    assert.strictEqual(auditedCalls.length, 5);
  });
});
