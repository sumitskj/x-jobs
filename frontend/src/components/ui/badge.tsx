import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-medium uppercase tracking-wider transition-colors",
  {
    variants: {
      variant: {
        amber: "border-signal-amber/30 bg-signal-amber/10 text-signal-amber",
        cyan: "border-signal-cyan/30 bg-signal-cyan/10 text-signal-cyan",
        muted: "border-ink-line bg-ink-raised text-ash-500",
      },
    },
    defaultVariants: {
      variant: "muted",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
