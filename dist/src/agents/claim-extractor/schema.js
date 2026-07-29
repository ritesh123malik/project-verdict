"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClaimsExtractionResultSchema = exports.ClaimSchema = exports.ClaimCategorySchema = void 0;
const zod_1 = require("zod");
exports.ClaimCategorySchema = zod_1.z.enum(["bugfix", "feature", "test", "refactor", "performance", "other"]);
exports.ClaimSchema = zod_1.z.object({
    id: zod_1.z.string().describe("A unique identifier for this claim within the extraction result"),
    text: zod_1.z.string().describe("The explicit, testable claim made in the PR (e.g., 'Fixes null pointer in checkout flow')"),
    category: exports.ClaimCategorySchema,
    filesImplicated: zod_1.z.array(zod_1.z.string()).describe("Paths to files mentioned or clearly implicated by this claim"),
    confidence: zod_1.z.number().min(0).max(1).describe("Confidence score (0.0 to 1.0) that this claim is explicitly made and testable")
});
exports.ClaimsExtractionResultSchema = zod_1.z.object({
    claims: zod_1.z.array(exports.ClaimSchema).describe("List of discrete claims extracted from the PR. May be empty if no clear claims are made.")
});
