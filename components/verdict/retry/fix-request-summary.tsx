interface FixRequestSummaryProps {
  claimText?: string;
  fixRequest?: any;
}

export function FixRequestSummary({ claimText, fixRequest }: FixRequestSummaryProps) {
  const failureReason =
    typeof fixRequest === "object"
      ? fixRequest?.failureReason ||
        fixRequest?.failingTests?.join(", ") ||
        JSON.stringify(fixRequest)
      : String(fixRequest || "Unit test failed initial empirical verification");

  return (
    <div className="bg-canvas p-md border border-hairline space-y-xs font-body">
      {claimText && (
        <div className="text-caption-sm text-mute uppercase font-ui">
          Target Claim Statement: &ldquo;{claimText}&rdquo;
        </div>
      )}
      <div className="text-body-strong text-ink uppercase font-ui text-[14px]">
        CODEX REPAIR INSTRUCTION / FIX REQUEST
      </div>
      <p className="text-body-md text-charcoal font-body leading-[1.5]">{failureReason}</p>
    </div>
  );
}
