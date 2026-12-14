import type { StudioMat, StudioMoulding } from "@framequote/types";

/*
  FRAME ADVICE
  Simple colour rules, the same ones a framer uses:
  1. The frame should stand out from the wall (one light, one dark).
  2. The frame should feel like the picture (warm with warm, cool with cool).
  3. The mat should stand out from the frame and suit the picture.
  Every frame gets points for these, and the best three are suggested.
*/

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** 0 = black, 1 = white. The eye sees green as brighter than red, and red as brighter than blue. */
export function brightness(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Above 0 = warm (red, yellow, brown). Below 0 = cool (blue). Around 0 = grey, black or white. */
export function warmth(hex: string): number {
  const [r, , b] = rgb(hex);
  return (r - b) / 255;
}

/** 0 to 1: how well two colours stand apart. A brightness difference of 0.45 is already plenty. */
const standsOut = (a: string, b: string) => Math.min(Math.abs(brightness(a) - brightness(b)) / 0.45, 1);
/** 0 to 1: how alike two colours feel. */
const feelsLike = (a: string, b: string) => 1 - Math.min(Math.abs(warmth(a) - warmth(b)) / 0.6, 1);

export type Advice = { moulding: StudioMoulding; mat?: StudioMat; reason: string };

function explain(frame: string, pictureHex: string, wallHex: string): string {
  const tone = warmth(pictureHex) > 0.08 ? "warm" : warmth(pictureHex) < -0.08 ? "cool" : "calm";
  const wall = brightness(wallHex) > 0.5 ? "light" : "dark";
  const reasons = [
    standsOut(frame, wallHex) > 0.6 && `stands out on your ${wall} wall`,
    feelsLike(frame, pictureHex) > 0.6 && `goes with the ${tone} colours of your picture`,
  ].filter(Boolean);
  return reasons.length ? `It ${reasons.join(" and ")}.` : "It is a quiet choice that blends in.";
}

/** The best three frames for a picture and a wall, each from a different colour group, with a mat that suits it. */
export function adviseFrames(pictureHex: string, wallHex: string, mouldings: StudioMoulding[], mats: StudioMat[]): Advice[] {
  const points = (m: StudioMoulding) => standsOut(m.swatch.base, wallHex) + feelsLike(m.swatch.base, pictureHex);
  const best = [...mouldings].sort((a, b) => points(b) - points(a));
  const oneOfEach = best.filter((m, i) => best.findIndex((other) => other.colour === m.colour) === i);

  return oneOfEach.slice(0, 3).map((moulding) => {
    const frame = moulding.swatch.base;
    const matPoints = (mat: StudioMat) => standsOut(mat.hex, frame) + standsOut(mat.hex, pictureHex) + feelsLike(mat.hex, pictureHex);
    const mat = [...mats].sort((a, b) => matPoints(b) - matPoints(a))[0];
    return { moulding, mat, reason: explain(frame, pictureHex, wallHex) };
  });
}
