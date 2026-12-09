import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** A white box with a soft border, used for product cards and panels. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-card border border-border bg-surface p-5 shadow-sm", className)}
      {...props}
    />
  );
}
