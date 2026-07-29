"use client";

import * as React from "react";

import { Button } from "@/components/verdict/button";

export function ShareLinkButton() {
  const [copied, setCopied] = React.useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback if clipboard API unavailable
    }
  };

  return (
    <Button
      variant="secondary"
      onClick={handleCopyLink}
      className="h-[44px] py-[10px] px-[24px] text-button-md font-ui rounded-lg inline-flex items-center gap-xs cursor-pointer select-none"
    >
      <span>{copied ? "✓ Link Copied!" : "Copy Shareable Link"}</span>
    </Button>
  );
}
