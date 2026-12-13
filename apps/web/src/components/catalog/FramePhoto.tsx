import type { FrameProduct } from "@framequote/types";
import { cn } from "@/lib/cn";

/** The real photo of a frame, added by the admin. By default it has the same shape as FramePreview, so cards line up. */
export function FramePhoto({ frame, className = "aspect-[4/5] w-full" }: { frame: Pick<FrameProduct, "name" | "photoUrl">; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={frame.photoUrl} alt={`${frame.name} frame`} loading="lazy" className={cn("rounded-sm object-contain", className)} />
  );
}
