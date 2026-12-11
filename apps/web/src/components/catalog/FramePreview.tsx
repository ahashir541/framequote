import type { CSSProperties } from "react";
import type { FrameProduct } from "@/lib/catalog-types";
import { cn } from "@/lib/cn";

/*
  Draws a framed picture with plain CSS, so we need no product photos yet.
  The moulding is one thick border with a different shade on each side:
  browsers join borders at 45°, which gives real-looking mitred corners.
  Light comes from the top left, so top/left are lighter and bottom/right darker.
*/

// Simple abstract "artworks" made from gradients.
const ARTWORKS = [
  // Desert dusk
  "radial-gradient(circle at 70% 30%, #f6d58e 0 12%, transparent 13%), linear-gradient(#e9a46a, #c46a4a 55%, #7a3b33 56%, #4e2a2a)",
  // Green hills
  "radial-gradient(ellipse at 30% 110%, #5f7d4a 0 45%, transparent 46%), radial-gradient(ellipse at 85% 115%, #3f5d38 0 50%, transparent 51%), linear-gradient(#bcd6dc, #e8eee6)",
  // Blue sea
  "linear-gradient(#cfe0ea 0 45%, #6f9bb6 45%, #2f5d7c)",
  // Calligraphy-like strokes on cream
  "radial-gradient(ellipse at 50% 50%, transparent 0 28%, #1f1a17 29% 31%, transparent 32%), linear-gradient(#efe6d2, #e4d7bc)",
];

type FramePreviewProps = {
  frame: Pick<FrameProduct, "name" | "swatch" | "faceWidthMm">;
  artwork?: number; // which of the ARTWORKS to show
  mat?: boolean; // show an off-white mat between frame and art
  className?: string;
};

export function FramePreview({ frame, artwork = 0, mat = true, className }: FramePreviewProps) {
  const { light, base, dark } = frame.swatch;
  // Wider mouldings get a thicker border. 1cqw = 1% of this preview's width.
  const faceWidth = Math.max(2.5, frame.faceWidthMm * 0.13);

  const frameStyle: CSSProperties = {
    borderStyle: "solid",
    borderWidth: `${faceWidth}cqw`,
    borderTopColor: light,
    borderLeftColor: base,
    borderRightColor: dark,
    borderBottomColor: dark,
    // Thin inner shadow so the frame looks raised from the picture.
    boxShadow: `inset 0 0 0 1px ${dark}, 0 10px 24px -8px rgb(0 0 0 / 0.45)`,
  };

  return (
    <div
      role="img"
      aria-label={`${frame.name} frame`}
      className={cn("@container aspect-[4/5] w-full", className)}
    >
      <div className="h-full w-full bg-[#f7f3ea]" style={frameStyle}>
        <div className={cn("h-full w-full", mat && "p-[9cqw] shadow-[inset_0_2px_4px_rgb(0_0_0/0.25)]")}>
          <div
            className="h-full w-full shadow-[inset_0_1px_3px_rgb(0_0_0/0.35)]"
            style={{ background: ARTWORKS[artwork % ARTWORKS.length] }}
          />
        </div>
      </div>
    </div>
  );
}
