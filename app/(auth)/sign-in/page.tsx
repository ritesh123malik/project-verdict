import * as React from "react";

import { UtilityBar } from "@/components/verdict/nav/utility-bar";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { AuthCard } from "@/components/verdict/auth/auth-card";
import { Footer } from "@/components/verdict/footer";

export default function SignInPage() {
  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body">
      <UtilityBar />
      <PrimaryNav />

      <main className="flex-1 flex items-center justify-center p-[24px] md:p-section">
        <React.Suspense
          fallback={
            <div className="bg-soft-cloud p-xl border border-hairline max-w-[560px] w-full text-body-md text-mute font-body">
              Loading authentication...
            </div>
          }
        >
          <AuthCard />
        </React.Suspense>
      </main>

      <Footer />
    </div>
  );
}
