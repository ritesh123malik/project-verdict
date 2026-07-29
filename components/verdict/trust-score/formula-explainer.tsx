export function FormulaExplainer() {
  return (
    <div className="bg-canvas p-section border border-hairline space-y-lg font-body">
      <div className="border-b border-hairline pb-sm">
        <h3 className="text-heading-lg text-ink font-heading uppercase tracking-tight">
          TRUST SCORE MATHEMATICAL FORMULA
        </h3>
        <p className="text-caption-md text-mute mt-xs">
          Empirical, deterministic scoring formula defined in Volume 2 backend architecture.
        </p>
      </div>

      {/* Prose Explanation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-section">
        {/* Step 1: Base Claim Weight */}
        <div className="space-y-xs">
          <div className="text-body-strong text-ink uppercase font-ui">1. Base Claim Weight</div>
          <p className="text-caption-md text-charcoal leading-[1.5]">
            Each extracted PR claim receives a base point value based on empirical evidence
            evaluation:
          </p>
          <ul className="text-caption-md text-mute space-y-[2px] list-disc pl-md">
            <li>
              <strong>Confirmed:</strong> 1.0 point
            </li>
            <li>
              <strong>Unverified:</strong> 0.5 points
            </li>
            <li>
              <strong>Contradicted / Exhausted:</strong> 0.0 points
            </li>
          </ul>
        </div>

        {/* Step 2: Retry Round Penalty */}
        <div className="space-y-xs">
          <div className="text-body-strong text-ink uppercase font-ui">2. Codex Retry Penalty</div>
          <p className="text-caption-md text-charcoal leading-[1.5]">
            Claims initially failing evidence tests that are subsequently fixed by Codex autonomous
            code repair incur a deduction:
          </p>
          <ul className="text-caption-md text-mute space-y-[2px] list-disc pl-md">
            <li>
              <strong>Deduction:</strong> -0.20 points per retry round
            </li>
            <li>
              <strong>Constraint:</strong> Applied only to confirmed fixes
            </li>
          </ul>
        </div>

        {/* Step 3: Normalization */}
        <div className="space-y-xs">
          <div className="text-body-strong text-ink uppercase font-ui">3. Scale Normalization</div>
          <p className="text-caption-md text-charcoal leading-[1.5]">
            The total achieved points across all claims are divided by the maximum possible points
            (1.0 × Claim Count) and scaled to 100:
          </p>
          <div className="bg-soft-cloud p-xs border border-hairline font-mono text-caption-sm text-ink mt-xs">
            Score = Math.round((Achieved / Max) &times; 100)
          </div>
        </div>
      </div>
    </div>
  );
}
