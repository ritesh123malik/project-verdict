import "dotenv/config";
import { evaluateClaimWithRetry } from "../src/agents/evaluation-engine/index";
import { validateReferences } from "../src/agents/evaluation-engine/reference-validator";
import { logger } from "../src/lib/logger";
import { EvidenceBundle } from "../src/types/evidence-bundle";
import { __setOpenAIClientForTesting } from "../src/lib/openai/client";
import { __setTrackAgentCallForTesting } from "../src/lib/openai/telemetry";

// Mock the telemetry so tests don't try to connect to Supabase database
__setTrackAgentCallForTesting(async () => {});

// Global state to control mock behavior
let currentTestScenario = "positive";

// Mock OpenAI client that returns predetermined responses for tests
class MockOpenAI {
  public chat = {
    completions: {
      create: async (params: any) => {
        const messages = params.messages;
        const isRetry = messages.some((m: any) => m.content.includes("SYSTEM VALIDATION FAILED"));

        // For Reference Validator Test, we simulate hallucination on first try, fix on second
        if (currentTestScenario === "adversarial") {
          if (!isRetry) {
            return {
              usage: { prompt_tokens: 10, completion_tokens: 10 },
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      claimId: "test-claim",
                      verdict: "confirmed",
                      confidence: 0.9,
                      explanation: "This is clear.",
                      evidenceReferences: ["hallucinated_reference.ts"],
                    }),
                  },
                },
              ],
            };
          } else {
            return {
              usage: { prompt_tokens: 10, completion_tokens: 10 },
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      claimId: "test-claim",
                      verdict: "unverified",
                      confidence: 0,
                      explanation: "I hallucinated, falling back to unverified.",
                      evidenceReferences: [],
                    }),
                  },
                },
              ],
            };
          }
        }

        // Return a normal response based on the mocked model name
        const verdictMap: Record<string, any> = {
          positive: {
            verdict: "confirmed",
            confidence: 1,
            explanation: "Confirmed.",
            evidenceReferences: ["src/index.ts"],
          },
          negative: {
            verdict: "contradicted",
            confidence: 1,
            explanation: "Contradicted.",
            evidenceReferences: ["src/index.ts"],
          },
          ambiguous: {
            verdict: "unverified",
            confidence: 0,
            explanation: "Ambiguous.",
            evidenceReferences: [],
          },
        };

        const data = verdictMap[currentTestScenario];

        return {
          usage: { prompt_tokens: 10, completion_tokens: 10 },
          choices: [
            {
              message: {
                content: JSON.stringify({
                  claimId: "test-claim",
                  ...data,
                }),
              },
            },
          ],
        };
      },
    },
  };
}

async function runTests() {
  const mockBundle: EvidenceBundle = {
    claimId: "test-claim",
    status: "has_evidence",
    filesImplicated: ["src/index.ts"],
    diffEvidence: [{ path: "src/index.ts", status: "modified", additions: 10, deletions: 5 }],
    testEvidence: [{ target: "npm test", passedCount: 5, failedCount: 0, failingTestNames: [] }],
    coverageEvidence: [],
    staticAnalysisEvidence: [],
  };

  const mockClient = new MockOpenAI();
  __setOpenAIClientForTesting(mockClient);

  try {
    logger.info("test", "Testing clear positive evidence");
    currentTestScenario = "positive";
    const positiveResult = await evaluateClaimWithRetry("test-claim", "Adds index", mockBundle);
    if (positiveResult.verdict !== "confirmed") throw new Error("Expected confirmed");

    logger.info("test", "Testing clear negative evidence");
    currentTestScenario = "negative";
    const negativeResult = await evaluateClaimWithRetry("test-claim", "Adds index", mockBundle);
    if (negativeResult.verdict !== "contradicted") throw new Error("Expected contradicted");

    logger.info("test", "Testing ambiguous evidence");
    currentTestScenario = "ambiguous";
    const ambiguousResult = await evaluateClaimWithRetry("test-claim", "Adds index", mockBundle);
    if (ambiguousResult.verdict !== "unverified") throw new Error("Expected unverified");

    logger.info("test", "Testing adversarial hallucination recovery");
    currentTestScenario = "adversarial";
    const adversarialResult = await evaluateClaimWithRetry("test-claim", "Adds index", mockBundle);
    if (adversarialResult.verdict !== "unverified")
      throw new Error("Expected fallback to unverified after hallucination");

    logger.info("test", "All Evaluation Engine tests passed!");
  } catch (e: any) {
    logger.error("test", "Test failed", { error: e.message });
    process.exit(1);
  }
}

runTests().catch((e) => {
  logger.error("test", "Test failed", { error: e.message });
  process.exit(1);
});
