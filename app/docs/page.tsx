import Link from "next/link";

import { Footer } from "@/components/verdict/footer";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { UtilityBar } from "@/components/verdict/nav/utility-bar";

const DOC_LINKS = [
  {
    href: "/judge",
    title: "Judge Mode",
    body: "Zero-credential walkthrough of seeded PR evaluations, trust scores, evidence, and Codex retries.",
  },
  {
    href: "https://github.com",
    title: "Repository & Architecture",
    body: "Public GitHub repository with commit history, pipeline docs, and known limitations.",
    external: true,
  },
  {
    href: "/status",
    title: "System Status",
    body: "Live health check for database connectivity used by the dashboard and judge demo.",
  },
];

export default function DocsPage() {
  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <UtilityBar />
      <PrimaryNav />
      <main className="flex-1 px-[48px] py-section max-w-[960px] mx-auto w-full space-y-xl">
        <header className="border-b border-hairline pb-md space-y-sm">
          <h1 className="text-heading-xl font-heading text-ink uppercase tracking-tight">
            Verdict Docs
          </h1>
          <p className="text-body-md text-charcoal max-w-[640px]">
            Quick links for hackathon judges and contributors. Start with Judge Mode for a
            credential-free demo of claims, evidence, and trust scoring.
          </p>
        </header>
        <ul className="space-y-md">
          {DOC_LINKS.map((item) => (
            <li key={item.title} className="border border-hairline-soft p-lg bg-soft-cloud">
              {item.external ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-heading-md font-heading text-ink uppercase hover:underline"
                >
                  {item.title}
                </a>
              ) : (
                <Link
                  href={item.href}
                  className="text-heading-md font-heading text-ink uppercase hover:underline"
                >
                  {item.title}
                </Link>
              )}
              <p className="text-body-md text-charcoal mt-sm">{item.body}</p>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
