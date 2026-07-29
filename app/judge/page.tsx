"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function JudgePage() {
  const router = useRouter();

  useEffect(() => {
    document.cookie =
      "judge_session=read_only_judge_active; path=/; max-age=86400; SameSite=Lax" +
      (window.location.protocol === "https:" ? "; Secure" : "");
    router.replace("/dashboard");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-canvas text-ink font-body">
      <div className="text-center space-y-md">
        <div className="text-heading-lg font-heading uppercase">Entering Judge Mode…</div>
        <p className="text-body-md text-mute">Redirecting to read-only demonstration dashboard.</p>
      </div>
    </div>
  );
}
