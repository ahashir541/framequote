import { artBackground } from "@/lib/artworks";
import type { CSSProperties } from "react";
import { WoodSides } from "./WoodSides";

export type FrameLook = {
  swatch: { light: string; base: string; dark: string };
  stripUrl?: string; // a strip of the real wood. Without it the frame is drawn in the swatch colours.
  faceWidthMm: number;
  matHex?: string;
  matBorderMm: number;
  matLayers?: number; // 2 = double mat
  widthMm: number;
  heightMm: number;
  art?: string; // the customer's own picture (object URL), or a default artwork
};

/** A double mat shows a thin strip of the second board around the picture. */
const SECOND_MAT_MM = 6;

const DEFAULT_ART =
  "radial-gradient(circle at 70% 30%, #f6d58e 0 12%, transparent 13%), linear-gradient(#e9a46a, #c46a4a 55%, #7a3b33 56%, #4e2a2a)";

/** Outer size of the finished frame in mm (art + mat on both sides + moulding on both sides). */
export function outerSize(look: FrameLook) {
  const mat = look.matHex ? look.matBorderMm : 0;
  return {
    w: look.widthMm + 2 * mat + 2 * look.faceWidthMm,
    h: look.heightMm + 2 * mat + 2 * look.faceWidthMm,
  };
}

/**
 * Draws the frame true to proportion: every part is a percentage of the outer size,
 * so the same component works as a big studio preview or a small frame on a wall photo.
 */
export function FramedArt({ look, style, className }: { look: FrameLook; style?: CSSProperties; className?: string }) {
  const { w, h } = outerSize(look);
  const mat = look.matHex ? look.matBorderMm : 0;
  const strip = mat && look.matLayers === 2 ? (SECOND_MAT_MM / h) * 100 : 0;
  const pct = (mm: number, of: number) => `${(mm / of) * 100}%`;
  const { light, base, dark } = look.swatch;

  return (
    <div
      className={className}
      style={{ position: "relative", containerType: "size", aspectRatio: `${w} / ${h}`, boxShadow: "0 12px 28px rgba(0,0,0,.35)", ...style }}
    >
      {/* Four mitred moulding sides, drawn as one border with a lit top-left. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderStyle: "solid",
          borderColor: `${light} ${dark} ${dark} ${base}`,
          // Border widths cannot be %, so use container units (1cqh = 1% of the frame height).
          borderWidth: `${(look.faceWidthMm / h) * 100}cqh ${(look.faceWidthMm / w) * 100}cqw`,
          boxSizing: "border-box",
        }}
      />
      {look.stripUrl && <WoodSides stripUrl={look.stripUrl} width="100cqw" height="100cqh" face={`${(look.faceWidthMm / h) * 100}cqh`} />}
      <div
        style={{
          position: "absolute",
          top: pct(look.faceWidthMm, h),
          bottom: pct(look.faceWidthMm, h),
          left: pct(look.faceWidthMm, w),
          right: pct(look.faceWidthMm, w),
          background: look.matHex ?? "transparent",
          boxShadow: "inset 0 2px 6px rgba(0,0,0,.35)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: pct(mat, h - 2 * look.faceWidthMm),
            bottom: pct(mat, h - 2 * look.faceWidthMm),
            left: pct(mat, w - 2 * look.faceWidthMm),
            right: pct(mat, w - 2 * look.faceWidthMm),
            background: look.art ? artBackground(look.art) : DEFAULT_ART,
            boxShadow: [
              mat && "inset 0 1px 3px rgba(0,0,0,.3)",
              strip && `0 0 0 ${strip}cqh #fffdf8, 0 0 2px calc(${strip}cqh + 1px) rgba(0,0,0,.45)`,
            ]
              .filter(Boolean)
              .join(", "),
          }}
        />
      </div>
    </div>
  );
}
