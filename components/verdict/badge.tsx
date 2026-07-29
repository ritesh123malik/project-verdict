import * as React from "react";

import { Badge as ShadcnBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface BadgeProps extends Omit<React.ComponentProps<typeof ShadcnBadge>, "variant"> {
  variant?: "promo" | "outline" | "success" | "sale" | "info";
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = "promo", ...props }, ref) => {
    const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
      promo:
        "bg-canvas border-[1px] border-hairline text-ink text-caption-sm rounded-lg py-[4px] px-[12px] shadow-none",
      outline:
        "border-[1px] border-hairline text-ink text-caption-sm rounded-lg py-[4px] px-[12px] shadow-none bg-transparent",
      success:
        "bg-green-100 border-[1px] border-green-300 text-green-800 text-caption-sm rounded-lg py-[4px] px-[12px] shadow-none",
      sale: "bg-red-100 border-[1px] border-red-300 text-red-800 text-caption-sm rounded-lg py-[4px] px-[12px] shadow-none",
      info: "bg-blue-100 border-[1px] border-blue-300 text-blue-800 text-caption-sm rounded-lg py-[4px] px-[12px] shadow-none",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center transition-colors",
          variants[variant],
          className,
        )}
        {...props}
      />
    );
  },
);
Badge.displayName = "Badge";

export { Badge };
