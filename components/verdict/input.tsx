import * as React from "react";

import { Input as ShadcnInput } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type InputProps = React.ComponentProps<typeof ShadcnInput>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <ShadcnInput
        type={type}
        className={cn(
          "shadow-none outline-none ring-0 border-0 transition-all",
          "bg-soft-cloud text-ink text-body-md rounded-md py-[8px] px-[16px] h-[40px]",
          "focus-visible:bg-canvas focus-visible:border-[2px] focus-visible:border-ink focus-visible:ring-[12px] focus-visible:ring-soft-cloud",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
