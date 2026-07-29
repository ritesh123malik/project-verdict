import Link from "next/link";

export function UtilityBar() {
  return (
    <div className="bg-soft-cloud text-caption-sm text-ink h-[36px] px-[48px] flex items-center justify-between border-b border-hairline-soft font-ui select-none">
      <div className="flex items-center gap-md">
        <span>Verdict AI Engine</span>
        <span className="text-mute">|</span>
        <span className="text-mute font-normal">Autonomous PR Verification</span>
      </div>
      <div className="flex items-center gap-xl font-medium">
        <Link
          href="/judge"
          className="hover:underline focus:outline-none min-h-[44px] min-w-[44px] inline-flex items-center"
        >
          Judge Mode
        </Link>
        <Link
          href="/docs"
          className="hover:underline focus:outline-none min-h-[44px] min-w-[44px] inline-flex items-center"
        >
          Docs
        </Link>
        <Link
          href="/api/health"
          className="hover:underline focus:outline-none min-h-[44px] min-w-[44px] inline-flex items-center"
        >
          API
        </Link>
        <Link
          href="/status"
          className="hover:underline focus:outline-none min-h-[44px] min-w-[44px] inline-flex items-center"
        >
          Status
        </Link>
        <a
          href="https://github.com/search?q=verdict+autonomous+ai+evaluation&type=repositories"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline focus:outline-none min-h-[44px] min-w-[44px] inline-flex items-center"
        >
          GitHub
        </a>
      </div>
    </div>
  );
}
