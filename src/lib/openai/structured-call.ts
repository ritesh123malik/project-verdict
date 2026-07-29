import { ZodSchema } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import OpenAI from "openai";

import { getOpenAIClient, getOpenAIModel, SYSTEM_PREAMBLE } from "./client";
import { trackAgentCall } from "./telemetry";

import { env } from "@/src/lib/env";
import { ContextLengthError, StructuredOutputError, ExternalServiceError } from "@/src/lib/errors";
import { logger } from "@/src/lib/logger";

export interface CallStructuredMeta {
  agentName: string;
  pipelineStage: string;
  schemaName: string;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

// Helper to wait
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Executes a structured OpenAI call with built-in retry, error mapping, telemetry, and system preamble injection.
 */
export async function callStructured<T>(
  schema: ZodSchema<T>,
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  meta: CallStructuredMeta,
): Promise<T> {
  const client = getOpenAIClient();
  const model = getOpenAIModel();

  // Inject system preamble if the first message is a system prompt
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
    // Or prepend a new system message
    finalMessages.unshift({ role: "system", content: SYSTEM_PREAMBLE });
  }

  const jsonSchema = zodToJsonSchema(schema, meta.schemaName);

  let attempt = 0;
  let lastError: unknown = null;

  const isGroq =
    client.apiKey.startsWith("gsk_") || (process.env.OPENAI_API_KEY || "").startsWith("gsk_");

  // For Groq/third-party providers, inject schema requirement in system prompt & use json_object
  if (isGroq) {
    if (finalMessages[0]?.role === "system") {
      finalMessages[0].content += `\n\nYou MUST respond with a valid JSON object adhering strictly to this JSON Schema:\n${JSON.stringify(jsonSchema, null, 2)}`;
    }
  }

  while (attempt < MAX_RETRIES) {
    attempt++;
    const startTime = Date.now();

    try {
      const response = await client.chat.completions.create({
        model,
        messages: finalMessages,
        response_format: isGroq
          ? { type: "json_object" }
          : {
              type: "json_schema",
              json_schema: {
                name: meta.schemaName,
                strict: true,
                schema: (jsonSchema as any).definitions?.[meta.schemaName] ?? jsonSchema,
              },
            },
        temperature: 0.1,
      });

      const latencyMs = Date.now() - startTime;
      const usage = response.usage;

      // Record Telemetry
      await trackAgentCall({
        agentName: meta.agentName,
        pipelineStage: meta.pipelineStage,
        promptTokens: usage?.prompt_tokens || 0,
        completionTokens: usage?.completion_tokens || 0,
        latencyMs,
        model,
        success: true,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new StructuredOutputError("OpenAI returned an empty content block.");
      }

      // We still parse locally to ensure typings
      const parsed = schema.parse(JSON.parse(content));
      return parsed;
    } catch (error: unknown) {
      const latencyMs = Date.now() - startTime;

      // If we got a response with tokens even on failure (e.g. length finish reason), we could track it,
      // but typically API errors don't include token usage. We log what we can.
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

      // Classification
      if (error instanceof OpenAI.APIError) {
        // 413 or token limit error
        if (error.status === 413 || error.code === "context_length_exceeded") {
          throw new ContextLengthError(
            `Context length exceeded on ${meta.agentName}: ${error.message}`,
            error,
          );
        }

        // 400 Bad Request usually means structured schema was rejected or inputs malformed (terminal)
        if (error.status === 400) {
          throw new StructuredOutputError(
            `Malformed request or schema rejected: ${error.message}`,
            error,
          );
        }

        // Rate limits (429) or transient server errors (5xx) -> retry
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

      // If it's a zod parsing error
      if (error.name === "ZodError") {
        throw new StructuredOutputError(
          `Validation failed against schema: ${error.message}`,
          error,
        );
      }

      // Exhausted retries or unknown terminal error
      throw new ExternalServiceError(
        `OpenAI call failed after ${attempt} attempts: ${error.message}`,
        error,
      );
    }
  }

  throw new ExternalServiceError(
    `Failed to fetch structured output after ${MAX_RETRIES} attempts.`,
    lastError,
  );
}
