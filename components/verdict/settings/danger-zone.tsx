"use client";

import { Button } from "@/components/verdict/button";

export function DangerZone() {
  const handleRevoke = () => {
    if (
      confirm(
        "Are you sure you want to revoke GitHub OAuth access? You will be signed out immediately.",
      )
    ) {
      window.location.href = "/sign-in";
    }
  };

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="border-b border-hairline pb-xs">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          ACCOUNT REVOCATION & DANGER ZONE
        </h2>
      </div>

      <div className="bg-soft-cloud p-lg border border-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-md">
        <div className="space-y-[2px]">
          <div className="text-body-strong font-heading text-ink text-[16px]">
            Revoke GitHub OAuth Access & Disconnect Account
          </div>
          <p className="text-caption-md text-mute font-body">
            Revoking access will disconnect all authorized repositories and purge active session
            tokens.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={handleRevoke}
          className="h-[44px] py-[10px] px-[24px] text-button-md font-ui rounded-lg shrink-0 cursor-pointer"
        >
          Revoke GitHub Access
        </Button>
      </div>
    </div>
  );
}
