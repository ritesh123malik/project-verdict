import { EvaluationVerdict } from "./schema";

import { EvidenceBundle } from "@/src/types/evidence-bundle";
import { logger } from "@/src/lib/logger";

/**
 * Deterministically checks if every evidenceReference cited by the model
 * actually exists somewhere in the EvidenceBundle.
 * Returns an array of hallucinatory (non-existent) references.
 */
export function validateReferences(verdict: EvaluationVerdict, bundle: EvidenceBundle): string[] {
  const invalidReferences: string[] = [];

  // Gather all valid string identifiers from the bundle for fast lookup
  const validIdentifiers = new Set<string>();

  // Diffs
  for (const diff of bundle.diffEvidence) {
    validIdentifiers.add(diff.path);
  }

  // Tests
  for (const test of bundle.testEvidence) {
    if (test.failingTestNames) {
      for (const name of test.failingTestNames) {
        validIdentifiers.add(name);
      }
    }
    // Also consider the target file as a valid identifier
    validIdentifiers.add(test.target);
  }

  // Coverage
  for (const cov of bundle.coverageEvidence) {
    if (cov.percentages) {
      for (const f of Object.keys(cov.percentages)) {
        validIdentifiers.add(f);
      }
    }
  }

  // Static Analysis
  for (const sa of bundle.staticAnalysisEvidence) {
    if (sa.issues) {
      for (const issue of sa.issues) {
        validIdentifiers.add(issue.file);
        validIdentifiers.add(issue.rule);
        validIdentifiers.add(`${issue.rule} in ${issue.file}`);
      }
    }
  }

  // Fallback string matching: If the cited string exists ANYWHERE in the raw JSON of the bundle,
  // we can consider it grounded. The user prompt says "cite specific identifiers".
  // A simple string search in the serialized bundle is a robust fallback for "does this string exist in the evidence".
  const bundleRawString = JSON.stringify(bundle);

  for (const ref of verdict.evidenceReferences) {
    if (!validIdentifiers.has(ref) && !bundleRawString.includes(ref)) {
      invalidReferences.push(ref);
    }
  }

  if (invalidReferences.length > 0) {
    logger.warn("reference-validator", `Hallucinated references detected`, {
      claimId: verdict.claimId,
      invalidReferences,
    });
  }

  return invalidReferences;
}
