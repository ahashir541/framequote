import type { CSSProperties } from "react";
import type { FrameProduct } from "@framequote/types";
import { WoodSides } from "@/components/studio/WoodSides";
import { cn } from "@/lib/cn";
import { ARTWORKS, artBackground, artUrl } from "@/lib/artworks";

/*
  Draws a framed picture with plain CSS around a real public-domain painting.
  The moulding is one thick border with a different shade on each side:
  browsers join borders at 45°, which gives real-looking mitred corners.
  Light comes from the top left, so top/left are lighter and bottom/right darker.
  If the admin added a photo of the real wood, it is laid over the border.
*/


type FramePreviewProps = {
  frame: Pick<FrameProduct, "name" | "swatch" | "stripUrl" | "faceWidthMm">;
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
      className={cn("@container relative aspect-[4/5] w-full", className)}
    >
      <div className="h-full w-full bg-[#f7f3ea]" style={frameStyle}>
        <div className={cn("h-full w-full", mat && "p-[9cqw] shadow-[inset_0_2px_4px_rgb(0_0_0/0.25)]")}>
          <div
            className="h-full w-full shadow-[inset_0_1px_3px_rgb(0_0_0/0.35)]"
            style={{ background: artBackground(artUrl(ARTWORKS[artwork % ARTWORKS.length].id)) }}
          />
        </div>
      </div>
      {/* The preview is 4:5, so its height is 125% of its width. */}
      {frame.stripUrl && <WoodSides stripUrl={frame.stripUrl} width="100cqw" height="125cqw" face={`${faceWidth}cqw`} />}
    </div>
  );
}
