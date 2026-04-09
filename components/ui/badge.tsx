import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#0099F2] text-white",
        secondary: "border-transparent bg-[--secondary] text-[--secondary-foreground]",
        destructive: "border-transparent bg-red-600 text-white",
        outline: "text-[--foreground]",
        success: "border-transparent bg-green-100 text-green-800 border-green-200",
        warning: "border-transparent bg-yellow-100 text-yellow-800 border-yellow-200",
        info: "border-transparent bg-[#e6f4fe] text-[#00557F] border-[#b3ddfb]",
        purple: "border-transparent bg-purple-100 text-purple-800 border-purple-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
