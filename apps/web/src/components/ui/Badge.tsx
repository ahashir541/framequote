import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "neutral" | "primary" | "gold" | "success" | "danger";

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-fg/5 text-fg border-border",
  primary: "bg-primary text-primary-fg border-transparent",
  // Gold is only a background here: dark ink text keeps it readable.
  gold: "bg-gold text-ink border-transparent",
  success: "bg-success/10 text-success border-success/30",
  danger: "bg-danger/10 text-danger border-danger/30",
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant };

/** A small label, for example "Best seller" or an order stage. */
export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
