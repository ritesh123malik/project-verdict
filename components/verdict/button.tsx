import * as React from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ButtonProps extends Omit<React.ComponentProps<typeof ShadcnButton>, "variant"> {
  variant?: "default" | "secondary" | "outline-on-image" | "icon-circular";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", ...props }, ref) => {
    // Override Shadcn defaults to match DESIGN.md exactly.
    // We explicitly strip out box-shadow and use exact DESIGN.md tokens.

    // Nike tap collapse effect applied via active state
    const baseClasses = "shadow-none font-ui transition-all active:scale-50 active:opacity-50";

    const variants = {
      default: "bg-ink text-on-primary text-button-md rounded-lg py-[16px] px-[32px] h-section",
      secondary: "bg-soft-cloud text-ink text-button-md rounded-lg py-[16px] px-[32px] h-[48px]",
      "outline-on-image": "bg-canvas text-ink text-button-md rounded-lg py-[12px] px-[24px]",
      "icon-circular":
        "bg-soft-cloud text-ink rounded-full size-[40px] p-0 flex items-center justify-center",
    };

    return (
      <ShadcnButton
        ref={ref}
        className={cn(baseClasses, variants[variant], className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button };
