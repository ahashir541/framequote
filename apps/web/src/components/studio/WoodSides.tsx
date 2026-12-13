import type { CSSProperties } from "react";

type WoodSidesProps = {
  stripUrl: string; // a lying strip of wood, its top edge is the outside of the frame
  width: string; // outer size of the frame and width of the wood, as CSS lengths
  height: string;
  face: string;
};

/**
 * Lays a photo of real wood on the four sides of a frame, like a carpenter:
 * four strips, each with its ends cut at 45°, turned so that the same edge is always outside.
 * The parent must have a position, and draws the plain colour under it while the photo loads.
 */
export function WoodSides({ stripUrl, width, height, face }: WoodSidesProps) {
  const strip = (length: string): CSSProperties => ({
    position: "absolute",
    width: length,
    height: face,
    background: `url("${stripUrl}") 0 0 / auto 100% repeat-x`,
    clipPath: `polygon(0 0, 100% 0, calc(100% - ${face}) 100%, ${face} 100%)`,
    transformOrigin: "0 0",
  });

  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ ...strip(width), top: 0, left: 0 }} />
      <div style={{ ...strip(height), top: 0, left: "100%", transform: "rotate(90deg)" }} />
      <div style={{ ...strip(width), top: "100%", left: "100%", transform: "rotate(180deg)" }} />
      <div style={{ ...strip(height), top: "100%", left: 0, transform: "rotate(-90deg)" }} />
      {/* Light from the top left: without it the four sides would look flat. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxSizing: "border-box",
          border: `${face} solid`,
          borderColor: "rgb(255 255 255 / .12) rgb(0 0 0 / .2) rgb(0 0 0 / .28) transparent",
        }}
      />
    </div>
  );
}
