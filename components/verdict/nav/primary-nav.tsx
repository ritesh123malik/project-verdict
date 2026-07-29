import Link from "next/link";

import { NotificationBell } from "./notification-bell";
import { GlobalSearch } from "./global-search";

import { Button } from "@/components/verdict/button";

interface PrimaryNavProps {
  isAuthenticated?: boolean;
  userEmail?: string | null | undefined;
}

export function PrimaryNav({ isAuthenticated = false, userEmail }: PrimaryNavProps) {
  return (
    <header className="bg-canvas border-b border-hairline-soft h-[64px] px-[48px] flex items-center justify-between font-ui sticky top-0 z-30">
      {/* Brand logo & Title */}
      <Link href="/" className="flex items-center gap-md focus:outline-none">
        <div className="w-[32px] h-[32px] bg-ink rounded-full flex items-center justify-center text-on-primary font-bold text-caption-md">
          V
        </div>
        <span className="text-body-strong text-ink tracking-tight font-heading uppercase text-[18px]">
          VERDICT
        </span>
      </Link>

      {/* Navigation links */}
      <nav className="hidden md:flex items-center gap-xxl">
        <Link
          href="/dashboard"
          className="text-body-strong text-ink hover:border-b-2 hover:border-ink py-[4px] min-h-[44px] inline-flex items-center"
        >
          Dashboard
        </Link>
        <Link
          href="/telemetry"
          className="text-body-strong text-ink hover:border-b-2 hover:border-ink py-[4px] min-h-[44px] inline-flex items-center"
        >
          Telemetry
        </Link>
        {isAuthenticated ? (
          <>
            <Link
              href="/repositories"
              className="text-body-strong text-ink hover:border-b-2 hover:border-ink py-[4px] min-h-[44px] inline-flex items-center"
            >
              Repositories
            </Link>
            <Link
              href="/settings"
              className="text-body-strong text-ink hover:border-b-2 hover:border-ink py-[4px] min-h-[44px] inline-flex items-center"
            >
              Settings
            </Link>
          </>
        ) : (
          <>
            <Link
              href="#how-it-works"
              className="text-body-strong text-ink hover:border-b-2 hover:border-ink py-[4px] min-h-[44px] inline-flex items-center"
            >
              How It Works
            </Link>
            <Link
              href="/docs"
              className="text-body-strong text-ink hover:border-b-2 hover:border-ink py-[4px] min-h-[44px] inline-flex items-center"
            >
              Docs
            </Link>
          </>
        )}
      </nav>

      {/* Right cluster */}
      <div className="flex items-center gap-md">
        {/* Global Search Pill */}
        <GlobalSearch />

        {isAuthenticated ? (
          <div className="flex items-center gap-sm">
            {/* Notification Bell — authenticated only */}
            <NotificationBell />

            {/* User avatar chip */}
            <div className="flex items-center gap-sm bg-soft-cloud border border-hairline px-md py-[6px] rounded-full text-caption-md font-body text-ink">
              <div className="w-[24px] h-[24px] rounded-full bg-ink text-on-primary flex items-center justify-center font-bold text-[11px]">
                {(userEmail || "U").charAt(0).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-mute font-medium">{userEmail || "User"}</span>
            </div>
          </div>
        ) : (
          <Link href="/sign-in">
            <button className="h-[44px] py-0 px-[24px] bg-ink text-white text-sm font-semibold rounded-full inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
              Connect GitHub
            </button>
          </Link>
        )}
      </div>
    </header>
  );
}
