import OpenAI from "openai";

/**
 * Represents a tool that an AI agent can execute.
 * Tools must be explicitly allowed per-agent via the registry.
 */
export interface Tool<TArgs = any, TResult = any> {
  /**
   * The name of the tool, matching the OpenAI tool name.
   */
  name: string;

  /**
   * The strict OpenAI definition schema.
   */
  definition: OpenAI.Chat.Completions.ChatCompletionTool;

  /**
   * The execution function.
   * Tool arguments proposed by the model are passed here.
   */
  execute: (args: TArgs, meta: import("../tool-call").CallWithToolsMeta) => Promise<TResult>;
}
