import type { StudioMat, StudioMoulding } from "@framequote/types";
import { describe, expect, it } from "vitest";
import { adviseFrames, brightness, warmth } from "./frame-advice";

const frame = (id: string, colour: StudioMoulding["colour"], base: string): StudioMoulding => ({
  id,
  name: id,
  colour,
  description: "",
  material: "wood",
  finish: "",
  depthMm: 20,
  faceWidthMm: 30,
  pricePerFtPaisa: 1000,
  swatch: { light: base, base, dark: base },
});
const frames = [
  frame("gold", "gold", "#c9a227"),
  frame("walnut", "walnut", "#5b3a29"),
  frame("walnut-2", "walnut", "#552719"),
  frame("black", "black", "#24211f"),
  frame("silver", "silver", "#a9adb1"),
  frame("white", "white", "#f2f0ec"),
];
const mat = (id: string, hex: string): StudioMat => ({ id, name: id, hex, pricePerSqftPaisa: 1000 });
const mats = [mat("ivory", "#f4efe3"), mat("black", "#1f1a17")];
const advise = (picture: string, wall: string) => adviseFrames(picture, wall, frames, mats).map((a) => a.moulding.id);

const WARM = "#a0643c";
const COOL = "#5a7896";

describe("frame advice", () => {
  it("measures how bright and how warm a colour is", () => {
    expect(brightness("#000000")).toBe(0);
    expect(brightness("#ffffff")).toBeCloseTo(1);
    expect(warmth(WARM)).toBeGreaterThan(0);
    expect(warmth(COOL)).toBeLessThan(0);
  });

  it("suggests dark wood for a warm picture on a white wall", () => {
    expect(advise(WARM, "#ffffff")[0]).toMatch(/walnut/);
  });

  it("suggests a light frame for a cool picture on a dark wall", () => {
    expect(advise(COOL, "#1c1c1c")[0]).toMatch(/silver|white/);
  });

  it("suggests three frames from different colour groups, each with a mat and a reason", () => {
    const advice = adviseFrames(WARM, "#ffffff", frames, mats);
    expect(new Set(advice.map((a) => a.moulding.colour)).size).toBe(3);
    expect(advice[0].mat?.id).toBe("ivory"); // a light mat inside a dark frame
    expect(advice[0].reason).toBe("It stands out on your light wall and goes with the warm colours of your picture.");
  });

  it("still works without mats", () => {
    expect(adviseFrames(WARM, "#ffffff", frames, [])[0].mat).toBeUndefined();
  });
});
