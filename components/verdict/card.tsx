import * as React from "react";

import {
  Card as ShadcnCard,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <ShadcnCard
      ref={ref}
      className={cn("bg-canvas rounded-none shadow-none border-0 p-0 overflow-hidden", className)}
      {...props}
    />
  ),
);
Card.displayName = "Card";

// Re-export other Card components without Shadcn's default padding (since DESIGN.md specifies p-0)
// and overriding any default borders/shadows they might carry.
const VCardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardHeader ref={ref} className={cn("p-0 space-y-sm", className)} {...props} />
  ),
);
VCardHeader.displayName = "CardHeader";

const VCardTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardTitle
      ref={ref}
      className={cn("text-heading-md font-heading text-ink leading-none", className)}
      {...props}
    />
  ),
);
VCardTitle.displayName = "CardTitle";

const VCardDescription = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardDescription
      ref={ref}
      className={cn("text-caption-md font-ui text-mute", className)}
      {...props}
    />
  ),
);
VCardDescription.displayName = "CardDescription";

const VCardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardContent ref={ref} className={cn("p-0", className)} {...props} />
  ),
);
VCardContent.displayName = "CardContent";

const VCardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardFooter ref={ref} className={cn("p-0 flex items-center pt-sm", className)} {...props} />
  ),
);
VCardFooter.displayName = "CardFooter";

export {
  Card,
  VCardHeader as CardHeader,
  VCardTitle as CardTitle,
  VCardDescription as CardDescription,
  VCardContent as CardContent,
  VCardFooter as CardFooter,
};
