import Link from "next/link";

import { Button } from "@/components/verdict/button";

export function ConnectRepositoryButton() {
  return (
    <Link href="/sign-in">
      <Button
        variant="default"
        className="bg-ink text-on-primary text-button-md rounded-lg py-[16px] px-[32px] h-[48px] min-h-[44px] inline-flex items-center gap-sm cursor-pointer"
      >
        <span className="text-[18px]">+</span>
        <span>Connect Repository</span>
      </Button>
    </Link>
  );
}
