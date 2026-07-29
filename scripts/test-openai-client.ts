import { test } from "node:test";
import * as assert from "node:assert";

import { z } from "zod";
import OpenAI from "openai";

import { callStructured } from "../src/lib/openai/structured-call";
import { __setOpenAIClientForTesting, SYSTEM_PREAMBLE } from "../src/lib/openai/client";
import { ContextLengthError, StructuredOutputError, ExternalServiceError } from "../src/lib/errors";
import * as telemetry from "../src/lib/openai/telemetry";

// Mock the trackAgentCall function to verify telemetry
let trackedCalls: telemetry.AgentCallTelemetry[] = [];

telemetry.__setTrackAgentCallForTesting(async (data) => {
  trackedCalls.push(data);
});

test("Shared OpenAI Client wrapper", async (t) => {
  t.beforeEach(() => {
    trackedCalls = [];
  });

  await t.test("callStructured succeeds and tracks telemetry", async () => {
    const TestSchema = z.object({ answer: z.string() });

    let sentMessages: any[] = [];

    const mockClient = {
      chat: {
        completions: {
          create: async (params: any) => {
            sentMessages = params.messages;
            return {
              usage: { prompt_tokens: 10, completion_tokens: 20 },
              choices: [{ message: { content: JSON.stringify({ answer: "hello" }) } }],
            };
          },
        },
      },
    } as any;

    __setOpenAIClientForTesting(mockClient);

    const result = await callStructured(TestSchema, [{ role: "user", content: "Say hello" }], {
      agentName: "test-agent",
      pipelineStage: "test",
      schemaName: "test_schema",
    });

    assert.strictEqual(result.answer, "hello");
    assert.strictEqual(trackedCalls.length, 1);
    assert.strictEqual(trackedCalls[0]!.promptTokens, 10);
    assert.strictEqual(trackedCalls[0]!.completionTokens, 20);
    assert.strictEqual(trackedCalls[0]!.success, true);

    // Check preamble was injected
    assert.strictEqual(sentMessages.length, 2);
    assert.strictEqual(sentMessages[0].role, "system");
    assert.strictEqual(sentMessages[0].content, SYSTEM_PREAMBLE);
  });

  await t.test("callStructured handles ContextLengthError specifically", async () => {
    const TestSchema = z.object({ answer: z.string() });

    const mockClient = {
      chat: {
        completions: {
          create: async () => {
            const err: any = new OpenAI.APIError(
              413,
              undefined,
              "Context length exceeded",
              undefined,
            );
            err.status = 413;
            err.code = "context_length_exceeded";
            throw err;
          },
        },
      },
    } as any;

    __setOpenAIClientForTesting(mockClient);

    await assert.rejects(
      callStructured(TestSchema, [{ role: "user", content: "too long" }], {
        agentName: "test-agent",
        pipelineStage: "test",
        schemaName: "test",
      }),
      (err: any) => err instanceof ContextLengthError,
    );

    assert.strictEqual(trackedCalls.length, 1);
    assert.strictEqual(trackedCalls[0]!.success, false);
  });
});
