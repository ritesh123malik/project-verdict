import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-canvas border-t border-hairline px-[48px] pt-section pb-[32px] font-ui">
      {/* 4-column link grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-section mb-section">
        {/* Column 1: Product */}
        <div className="space-y-md">
          <h4 className="text-body-strong text-ink uppercase tracking-tight">Product</h4>
          <ul className="space-y-sm text-caption-md text-mute">
            <li>
              <Link href="/judge" className="hover:underline">
                Judge Mode (Zero Login)
              </Link>
            </li>
            <li>
              <Link href="#features" className="hover:underline">
                Autonomous PR Verification
              </Link>
            </li>
            <li>
              <Link href="#how-it-works" className="hover:underline">
                Claim Extraction Engine
              </Link>
            </li>
            <li>
              <Link href="#telemetry" className="hover:underline">
                Real-Time Telemetry
              </Link>
            </li>
            <li>
              <Link href="/docs" className="hover:underline">
                Documentation & Guides
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 2: Engine */}
        <div className="space-y-md">
          <h4 className="text-body-strong text-ink uppercase tracking-tight">Engine</h4>
          <ul className="space-y-sm text-caption-md text-mute">
            <li>
              <span className="text-ink">Codex Repair Agent</span>
            </li>
            <li>
              <span className="text-ink">Vitest Sandbox Runner</span>
            </li>
            <li>
              <span className="text-ink">Dual-Pass Evaluator</span>
            </li>
            <li>
              <span className="text-ink">Trust Score Algorithm</span>
            </li>
          </ul>
        </div>

        {/* Column 3: Telemetry */}
        <div className="space-y-md">
          <h4 className="text-body-strong text-ink uppercase tracking-tight">Telemetry</h4>
          <ul className="space-y-sm text-caption-md text-mute">
            <li>
              <Link href="/api/telemetry/pipeline-cost" className="hover:underline">
                Cost Metrics API
              </Link>
            </li>
            <li>
              <Link href="/api/telemetry/stage-timing" className="hover:underline">
                Stage Timing API
              </Link>
            </li>
            <li>
              <Link href="/api/telemetry/retry-effectiveness" className="hover:underline">
                Retry Effectiveness API
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Legal & System */}
        <div className="space-y-md">
          <h4 className="text-body-strong text-ink uppercase tracking-tight">System</h4>
          <ul className="space-y-sm text-caption-md text-mute">
            <li>
              <span className="text-ink">Next.js 15 & React 19</span>
            </li>
            <li>
              <span className="text-ink">Supabase Postgres</span>
            </li>
            <li>
              <span className="text-ink">Nike Design System</span>
            </li>
            <li>
              <span className="text-ink">Hackathon Volume 3</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-hairline-soft pt-xl flex flex-col md:flex-row items-center justify-between gap-md text-utility-xs text-mute font-legal">
        <div>&copy; {new Date().getFullYear()} Verdict AI. All rights reserved.</div>
        <div className="flex gap-xl">
          <span>Terms of Service</span>
          <span>Privacy Policy</span>
          <span>Security Architecture</span>
        </div>
      </div>
    </footer>
  );
}
