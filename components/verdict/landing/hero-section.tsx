import Link from "next/link";

import { Button } from "@/components/verdict/button";

export function HeroSection() {
  return (
    <section className="bg-canvas px-[48px] py-[64px] border-b border-hairline-soft select-none">
      {/* Campaign Tile Container */}
      <div className="bg-soft-cloud p-[48px] md:p-[64px] rounded-none border border-hairline-soft flex flex-col justify-between min-h-[480px]">
        {/* Top Tag */}
        <div className="text-caption-sm text-mute uppercase tracking-widest font-ui">
          Verdict Autonomous Pipeline v2.0
        </div>

        {/* Hero Headline & Subheadline */}
        <div className="space-y-xl my-[32px]">
          {/* EXACTLY ONE <h1> on the entire landing page, strictly using display-campaign token (96px, line-height 0.9, uppercase) */}
          <h1 className="text-[48px] sm:text-[64px] md:text-[96px] leading-[0.9] font-medium font-display-campaign uppercase text-ink tracking-tight">
            AUTONOMOUS PR VERIFICATION
          </h1>

          <p className="text-body-md text-charcoal font-body max-w-[720px] leading-[1.5]">
            Verdict checks whether AI-generated pull requests actually do what they claim — by
            running the code inside isolated Docker sandboxes, not by re-reading the diff.
          </p>
        </div>

        {/* Primary CTA — Judge Mode first for hackathon zero-credential access */}
        <div className="flex flex-col sm:flex-row items-start gap-md">
          <Link href="/judge">
            <Button
              variant="default"
              className="bg-ink text-on-primary text-button-md rounded-lg py-[16px] px-[32px] h-[48px] min-h-[44px] inline-flex items-center justify-center cursor-pointer"
            >
              Enter Judge Mode
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button
              variant="outline"
              className="bg-transparent text-ink border-ink text-button-md rounded-lg py-[16px] px-[32px] h-[48px] min-h-[44px] inline-flex items-center justify-center cursor-pointer"
            >
              Connect GitHub
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
