import OpenAI from "openai";

import { getOpenAIClient, getOpenAIModel, SYSTEM_PREAMBLE } from "./client";
import { trackAgentCall } from "./telemetry";
import { registry } from "./tools/registry";
import { auditToolCall } from "./tools/audit-log";

import { env } from "@/src/lib/env";
import { ContextLengthError, ExternalServiceError } from "@/src/lib/errors";
import { logger } from "@/src/lib/logger";

export interface CallWithToolsMeta {
  agentName: string;
  pipelineStage: string;
  pipelineRunId?: string;
  workspacePath?: string;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;
const MAX_ROUNDS = 5;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let callWithToolsImpl: typeof _callWithTools = _callWithTools;

export function __setCallWithToolsForTesting(impl: typeof _callWithTools | undefined) {
  callWithToolsImpl = impl ?? _callWithTools;
}

/**
 * Executes a tool-calling OpenAI completion with built-in retry, telemetry, and system preamble injection.
 */
export async function callWithTools(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  allowedTools: string[],
  meta: CallWithToolsMeta,
  toolChoice: OpenAI.Chat.Completions.ChatCompletionToolChoiceOption = "auto",
): Promise<OpenAI.Chat.Completions.ChatCompletionMessage> {
  return callWithToolsImpl(messages, allowedTools, meta, toolChoice);
}

async function _callWithTools(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  allowedTools: string[],
  meta: CallWithToolsMeta,
  toolChoice: OpenAI.Chat.Completions.ChatCompletionToolChoiceOption = "auto",
): Promise<OpenAI.Chat.Completions.ChatCompletionMessage> {
  const client = getOpenAIClient();
  const model = env.OPENAI_MODEL;

  // Lookup tools from registry
  const executableTools = registry.getAllowedTools(allowedTools);
  const tools = executableTools.length > 0 ? executableTools.map((t) => t.definition) : undefined;

  let finalMessages = [...messages];
  if (finalMessages.length > 0 && finalMessages[0]?.role === "system") {
    const existingSystemMessage =
      finalMessages[0] as OpenAI.Chat.Completions.ChatCompletionSystemMessageParam;
    finalMessages[0] = {
      ...existingSystemMessage,
      role: "system",
      content: `${SYSTEM_PREAMBLE}\n\n${existingSystemMessage.content}`,
    };
  } else {
    finalMessages.unshift({ role: "system", content: SYSTEM_PREAMBLE });
  }

  let rounds = 0;

  while (rounds < MAX_ROUNDS) {
    rounds++;
    let attempt = 0;
    let lastError: unknown = null;
    let responseMessage: OpenAI.Chat.Completions.ChatCompletionMessage | null = null;

    while (attempt < MAX_RETRIES) {
      attempt++;
      const startTime = Date.now();

      try {
        const requestPayload: unknown = {
          model,
          messages: finalMessages,
          temperature: 0.1,
        };
        if (tools) {
          requestPayload.tools = tools;
          requestPayload.tool_choice = toolChoice;
        }

        const response = await client.chat.completions.create(requestPayload);

        const latencyMs = Date.now() - startTime;
        const usage = response.usage;

        await trackAgentCall({
          agentName: meta.agentName,
          pipelineStage: meta.pipelineStage,
          promptTokens: usage?.prompt_tokens || 0,
          completionTokens: usage?.completion_tokens || 0,
          latencyMs,
          model,
          success: true,
        });

        const message = response.choices[0]?.message;
        if (!message) {
          throw new Error("OpenAI returned no choices.");
        }

        responseMessage = message;
        break; // Break out of retry loop on success
      } catch (error: unknown) {
        const latencyMs = Date.now() - startTime;

        await trackAgentCall({
          agentName: meta.agentName,
          pipelineStage: meta.pipelineStage,
          promptTokens: 0,
          completionTokens: 0,
          latencyMs,
          model,
          success: false,
        });

        lastError = error;

        if (error instanceof OpenAI.APIError) {
          if (error.status === 413 || error.code === "context_length_exceeded") {
            throw new ContextLengthError(
              `Context length exceeded on ${meta.agentName}: ${error.message}`,
              error,
            );
          }

          if (error.status === 429 || (error.status && error.status >= 500)) {
            logger.warn("openai-client", `Transient API error on attempt ${attempt}`, {
              status: error.status,
              message: error.message,
            });
            if (attempt < MAX_RETRIES) {
              const jitter = Math.random() * 500;
              await sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt - 1) + jitter);
              continue;
            }
          }
        }

        throw new ExternalServiceError(
          `OpenAI call failed after ${attempt} attempts: ${error.message}`,
          error,
        );
      }
    }

    if (!responseMessage) {
      throw new ExternalServiceError(
        `Failed to fetch tool completion after ${MAX_RETRIES} attempts.`,
        lastError,
      );
    }

    // Append the assistant's message (which might contain tool calls) to the conversation
    finalMessages.push(responseMessage as any);

    // If there are no tool calls, the model has finished its reasoning/answering
    if (!responseMessage.tool_calls || responseMessage.tool_calls.length === 0) {
      return responseMessage;
    }

    // Otherwise, execute the requested tools sequentially
    for (const toolCall of responseMessage.tool_calls) {
      if (toolCall.type !== "function") continue;
      const toolName = toolCall.function.name;
      const tool = executableTools.find((t) => t.name === toolName);

      let toolArgs: unknown;
      let toolResult: unknown;
      let errorEncountered = false;
      let stringifiedResult = "";

      try {
        toolArgs = JSON.parse(toolCall.function.arguments || "{}");
      } catch (err: unknown) {
        toolArgs = toolCall.function.arguments; // raw string
        errorEncountered = true;
        toolResult = `Error parsing JSON arguments: ${err.message}`;
        stringifiedResult = toolResult;
      }

      if (!tool) {
        // This should theoretically never happen since OpenAI only proposes from the provided list,
        // but if it hallucinates a tool, we reject it locally.
        errorEncountered = true;
        toolResult = `Security/Validation Error: Tool '${toolName}' is not available.`;
        stringifiedResult = toolResult;
      }

      if (!errorEncountered) {
        try {
          toolResult = await tool!.execute(toolArgs, meta);
          stringifiedResult =
            typeof toolResult === "string" ? toolResult : JSON.stringify(toolResult);
        } catch (err: unknown) {
          errorEncountered = true;
          toolResult = { error: err.message, stack: err.stack };
          stringifiedResult = `Execution error: ${err.message}`;
        }
      }

      // Audit log the tool execution (regardless of success/failure)
      await auditToolCall({
        agentName: meta.agentName,
        toolName,
        arguments: toolArgs,
        result: toolResult,
        ...(meta.pipelineRunId ? { pipelineRunId: meta.pipelineRunId } : {}),
      });

      // Inform the model of the result
      finalMessages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: stringifiedResult,
      });
    }
  }

  throw new Error(
    `Tool calling loop exceeded MAX_ROUNDS (${MAX_ROUNDS}). Model is likely stuck in a loop.`,
  );
}
