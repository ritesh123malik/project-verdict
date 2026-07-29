import Link from "next/link";

import { Footer } from "@/components/verdict/footer";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { UtilityBar } from "@/components/verdict/nav/utility-bar";
import { prisma } from "@/src/lib/db/client";

export const dynamic = "force-dynamic";

async function getStatus() {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      ok: true,
      database: "healthy" as const,
      latencyMs: Date.now() - started,
    };
  } catch {
    return {
      ok: false,
      database: "unhealthy" as const,
      latencyMs: Date.now() - started,
    };
  }
}

export default async function StatusPage() {
  const status = await getStatus();

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <UtilityBar />
      <PrimaryNav />
      <main className="flex-1 px-[48px] py-section max-w-[720px] mx-auto w-full space-y-xl">
        <header className="border-b border-hairline pb-md space-y-sm">
          <h1 className="text-heading-xl font-heading text-ink uppercase tracking-tight">
            System Status
          </h1>
          <p className="text-body-md text-charcoal">
            Public health view for judges. For machine-readable checks use{" "}
            <Link href="/api/health" className="underline">
              /api/health
            </Link>
            .
          </p>
        </header>

        <div className="border border-hairline-soft bg-soft-cloud p-lg space-y-md">
          <div className="flex items-center justify-between">
            <span className="text-body-strong uppercase font-heading">Overall</span>
            <span className={status.ok ? "text-ink font-medium" : "text-mute"}>
              {status.ok ? "Operational" : "Degraded"}
            </span>
          </div>
          <div className="flex items-center justify-between text-body-md">
            <span>Database</span>
            <span>
              {status.database} ({status.latencyMs}ms)
            </span>
          </div>
          <p className="text-caption-md text-mute">Checked at {new Date().toISOString()}</p>
        </div>

        <Link href="/judge" className="text-body-md underline text-ink">
          Enter Judge Mode →
        </Link>
      </main>
      <Footer />
    </div>
  );
}
