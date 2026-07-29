import Link from "next/link";

import { Button } from "@/components/verdict/button";

export function CTASection() {
  return (
    <section className="bg-canvas px-[48px] py-section border-b border-hairline-soft select-none">
      <div className="bg-soft-cloud p-[48px] md:p-[64px] rounded-none border border-hairline flex flex-col md:flex-row items-start md:items-center justify-between gap-xl">
        <div className="space-y-sm max-w-[640px]">
          <h3 className="text-heading-xl font-heading text-ink uppercase tracking-tight">
            READY TO AUTOMATE PR TRUST?
          </h3>
          <p className="text-body-md text-charcoal font-body leading-[1.5]">
            Connect your repository in under 2 minutes and eliminate manual PR claim verification
            with autonomous evidence evaluation.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-md">
          <Link href="/judge">
            <Button
              variant="default"
              className="bg-ink text-on-primary text-button-md rounded-lg py-[16px] px-[32px] h-[48px] min-h-[44px] inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
            >
              Enter Judge Mode
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button
              variant="outline"
              className="bg-transparent text-ink border-ink text-button-md rounded-lg py-[16px] px-[32px] h-[48px] min-h-[44px] inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
            >
              Connect GitHub
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
