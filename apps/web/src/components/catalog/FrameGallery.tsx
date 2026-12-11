"use client";

import { useState, type ReactNode } from "react";
import type { FrameProduct } from "@/lib/catalog-types";
import { cn } from "@/lib/cn";
import { FramePreview } from "./FramePreview";

type View = "front" | "corner" | "wall";

const VIEW_LABELS: Record<View, string> = {
  front: "Front",
  corner: "Corner detail",
  wall: "On a wall",
};

/** Draws one of the three gallery pictures. Used for the big picture and the small thumbnails. */
function GalleryView({ frame, view }: { frame: FrameProduct; view: View }): ReactNode {
  if (view === "corner") {
    // Zoom into the top-left corner to show the mitre joint and the moulding profile.
    return (
      <div className="h-full w-full overflow-hidden bg-stage">
        <div className="origin-top-left scale-[2.6] p-[6%]">
          <FramePreview frame={frame} artwork={2} />
        </div>
      </div>
    );
  }
  if (view === "wall") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(#d9cfc0,#cbbfae_85%,#8d7b66_85%,#7a6955)] px-[30%] pb-[10%]">
        <FramePreview frame={frame} artwork={1} />
      </div>
    );
  }
  return (
    <div className="h-full w-full bg-stage px-[16%] py-[10%]">
      <FramePreview frame={frame} artwork={0} />
    </div>
  );
}

/** A big picture with three thumbnails under it; clicking a thumbnail swaps the big picture. */
export function FrameGallery({ frame }: { frame: FrameProduct }) {
  const [view, setView] = useState<View>("front");

  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-card">
        <GalleryView frame={frame} view={view} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3" role="group" aria-label="Gallery views">
        {(Object.keys(VIEW_LABELS) as View[]).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={view === option}
            aria-label={VIEW_LABELS[option]}
            onClick={() => setView(option)}
            className={cn(
              "aspect-square overflow-hidden rounded-lg border-2",
              view === option ? "border-primary" : "border-transparent hover:border-border",
            )}
          >
            {/* The thumbnail picture is decoration: the button's label already says what it shows */}
            <div aria-hidden="true" className="pointer-events-none h-full w-full">
              <GalleryView frame={frame} view={option} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
