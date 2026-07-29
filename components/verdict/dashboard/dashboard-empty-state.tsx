import Link from "next/link";

import { Button } from "@/components/verdict/button";

export function DashboardEmptyState() {
  return (
    <div className="bg-soft-cloud p-[48px] md:p-[64px] border border-hairline rounded-none shadow-none text-center max-w-[640px] mx-auto space-y-lg my-section">
      <div className="w-[48px] h-[48px] bg-ink text-on-primary rounded-full flex items-center justify-center text-heading-lg mx-auto font-heading">
        V
      </div>
      <div className="space-y-xs">
        <h3 className="text-heading-lg font-heading text-ink uppercase tracking-tight">
          NO PIPELINE ACTIVITY YET
        </h3>
        <p className="text-body-md text-mute font-body leading-[1.5] max-w-[480px] mx-auto">
          Connect your GitHub repository or open a pull request to trigger your first autonomous
          verification run.
        </p>
      </div>

      <div className="pt-md">
        <Link href="/sign-in">
          <Button
            variant="default"
            className="bg-ink text-on-primary text-button-md rounded-lg py-[16px] px-[32px] h-[48px] min-h-[44px] inline-flex items-center justify-center cursor-pointer"
          >
            Connect GitHub Repository
          </Button>
        </Link>
      </div>
    </div>
  );
}
