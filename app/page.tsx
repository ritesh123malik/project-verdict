import { UtilityBar } from "@/components/verdict/nav/utility-bar";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { HeroSection } from "@/components/verdict/landing/hero-section";
import { HowItWorksGrid } from "@/components/verdict/landing/how-it-works-grid";
import { ProofStat } from "@/components/verdict/landing/proof-stat";
import { CTASection } from "@/components/verdict/landing/cta-section";
import { Footer } from "@/components/verdict/footer";

export default function LandingPage() {
  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      {/* Accessibility Skip-to-content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-md focus:bg-ink focus:text-on-primary focus:rounded-lg"
      >
        Skip to main content
      </a>

      {/* Shared Navigation */}
      <UtilityBar />
      <PrimaryNav />

      {/* Main Page Content */}
      <main id="main-content" className="flex-1">
        <HeroSection />
        <HowItWorksGrid />
        <ProofStat />
        <CTASection />
      </main>

      {/* Shared Footer */}
      <Footer />
    </div>
  );
}
