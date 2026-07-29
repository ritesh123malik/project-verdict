/**
 * PROOF SECTION (Real Telemetry Stat)
 *
 * Source: Sourced directly from Volume 2 Prompt 44 live end-to-end verification run log
 * File: docs/backend/end-to-end-verification-run.md (Timestamped: 2026-07-27 T16:12:47+05:30)
 *
 * Metrics:
 * - Retry Effectiveness Rate: 42.86% (3 of 7 retries resulted in confirmed fixes)
 * - Average Token Cost: $0.00206 per pipeline run (2,817 in / 505 out)
 * - End-to-End Execution Speed: 28.89 seconds (Ingestion -> Fix -> Verdict)
 */

export function ProofStat() {
  return (
    <section
      id="telemetry"
      className="bg-soft-cloud px-[48px] py-section border-b border-hairline-soft select-none"
    >
      <div className="mb-section">
        <div className="text-caption-sm text-mute uppercase font-ui tracking-wider mb-xs">
          Verified Benchmarks &bull; Volume 2 E2E Run Evidence
        </div>
        <h2 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
          REAL PIPELINE TELEMETRY
        </h2>
      </div>

      {/* 3-column Telemetry Numerals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-section border-t border-b border-hairline py-section">
        {/* Metric 1: Retry Effectiveness */}
        <div className="space-y-sm">
          {/* Display numeral scale treatment restricted to numerals */}
          <div className="text-[64px] md:text-[80px] font-medium font-display-campaign leading-none text-ink tracking-tight">
            42.86%
          </div>
          <div className="text-body-strong font-body text-ink">Retry Effectiveness Rate</div>
          <p className="text-caption-md font-body text-mute">
            Percentage of CONTRADICTED claims successfully repaired into CONFIRMED verdicts by Codex
            code fixes.
          </p>
        </div>

        {/* Metric 2: Average Pipeline Cost */}
        <div className="space-y-sm">
          <div className="text-[64px] md:text-[80px] font-medium font-display-campaign leading-none text-ink tracking-tight">
            $0.002
          </div>
          <div className="text-body-strong font-body text-ink">Token Cost / Pipeline Run</div>
          <p className="text-caption-md font-body text-mute">
            Average LLM token expenditure per PR evaluation (2,817 prompt / 505 completion tokens).
          </p>
        </div>

        {/* Metric 3: Pipeline Speed */}
        <div className="space-y-sm">
          <div className="text-[64px] md:text-[80px] font-medium font-display-campaign leading-none text-ink tracking-tight">
            28.89s
          </div>
          <div className="text-body-strong font-body text-ink">End-to-End Speed</div>
          <p className="text-caption-md font-body text-mute">
            Total wall-clock duration from GitHub PR webhook ingestion to final trust score
            persistence.
          </p>
        </div>
      </div>
    </section>
  );
}
