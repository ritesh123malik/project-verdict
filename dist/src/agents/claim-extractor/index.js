"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractClaims = extractClaims;
const openai_1 = __importDefault(require("openai"));
const zod_1 = require("openai/helpers/zod");
const schema_1 = require("./schema");
const prompt_1 = require("./prompt");
const errors_1 = require("@/src/lib/errors");
/**
 * Executes the Claim Extraction agent logic against the OpenAI API.
 * This function is pure and stateless; it does not interact with the database.
 *
 * Forward Dependency Note: A new inline OpenAI client is instantiated here.
 * When Prompt 26 (Shared LLM Client) lands, this should be refactored to use the injected/shared client.
 */
async function extractClaims(input, openAiApiKey) {
    const client = new openai_1.default({ apiKey: openAiApiKey });
    const userPrompt = (0, prompt_1.buildUserPrompt)(input.title, input.body, input.commits, input.parsedDiffSummary);
    try {
        const response = await client.beta.chat.completions.parse({
            model: "gpt-4o-2024-08-06",
            messages: [
                { role: "system", content: prompt_1.SYSTEM_PROMPT },
                { role: "user", content: userPrompt }
            ],
            response_format: (0, zod_1.zodResponseFormat)(schema_1.ClaimsExtractionResultSchema, "claims_extraction"),
            temperature: 0.1 // Low temperature for deterministic, factual extraction
        });
        const parsedResult = response.choices[0]?.message?.parsed;
        if (!parsedResult) {
            throw new Error("OpenAI failed to return a parsed result.");
        }
        return parsedResult;
    }
    catch (error) {
        if (error.status === 429) {
            throw new errors_1.ExternalServiceError("Rate limited by OpenAI.", error);
        }
        // If structured output validation fails internally, OpenAI throws a LengthFinishReasonError or similar.
        // Or if our schema is rejected.
        throw new errors_1.ExternalServiceError(`Failed to extract claims: ${error.message}`, error);
    }
}
