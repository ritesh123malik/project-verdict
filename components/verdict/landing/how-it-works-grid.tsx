import { Card, CardHeader, CardTitle, CardDescription } from "@/components/verdict/card";

const STEPS = [
  {
    stepNumber: "01",
    title: "Claim Extraction",
    description: "Parses PR titles, descriptions, and commit diffs into verifiable claim schemas.",
    badge: "LLM Extraction",
  },
  {
    stepNumber: "02",
    title: "Sandboxed Verification",
    description:
      "Executes unit and integration checks inside isolated Docker sandboxes (`--network none`) to gather execution evidence.",
    badge: "Sandbox Execution",
  },
  {
    stepNumber: "03",
    title: "Codex-Driven Fix",
    description:
      "Invokes Codex repair agents to generate targeted code patches when claims fail verification.",
    badge: "Codex Repair",
  },
  {
    stepNumber: "04",
    title: "Re-Verification & Trust Score",
    description:
      "Re-runs verification on repaired code patches and computes an objective 0–100 Trust Score.",
    badge: "Scoring Engine",
  },
];

export function HowItWorksGrid() {
  return (
    <section
      id="how-it-works"
      className="bg-canvas px-[48px] py-section border-b border-hairline-soft"
    >
      <div className="mb-section">
        <h2 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
          HOW VERDICT WORKS
        </h2>
        <p className="text-body-md text-mute font-body mt-xs">
          A four-stage autonomous evaluation and repair cycle per pull request.
        </p>
      </div>

      {/* 4-up Grid following Category Icon Card pattern */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-section">
        {STEPS.map((step) => (
          <Card
            key={step.stepNumber}
            className="bg-soft-cloud p-xl border border-hairline flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <div className="flex items-center justify-between mb-md">
                <span className="text-heading-lg font-heading text-ink">{step.stepNumber}</span>
                <span className="text-caption-sm bg-canvas px-sm py-[4px] border border-hairline text-ink rounded-lg font-ui">
                  {step.badge}
                </span>
              </div>
              <CardHeader className="p-0">
                <CardTitle className="text-body-strong font-body text-ink text-[18px]">
                  {step.title}
                </CardTitle>
                <CardDescription className="text-caption-md text-charcoal font-body leading-[1.5] mt-xs">
                  {step.description}
                </CardDescription>
              </CardHeader>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
