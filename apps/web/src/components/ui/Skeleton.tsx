import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * A grey placeholder shown while content loads. It is hidden from screen
 * readers, and the pulse stops for people who turn off animations.
 */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-md bg-fg/10 animate-pulse motion-reduce:animate-none", className)}
      {...props}
    />
  );
}
