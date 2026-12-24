import type { StudioMoulding } from "@framequote/types";
import { describe, expect, it } from "vitest";
import { findSamples } from "./frame-catalogue";

const sample = (id: string, more: Partial<StudioMoulding> = {}): StudioMoulding => ({
  id, name: id, description: "", colour: "gold", material: "wood", finish: "", faceWidthMm: 70, depthMm: 45, pricePerFtPaisa: 100,
  swatch: { light: "#fff", base: "#888", dark: "#000" }, ...more,
});
const samples = [
  sample("Plain", { colour: "black" }),
  sample("Dark", { code: "FG006-360S", colour: "walnut", stripUrl: "a.jpg" }),
  sample("Carved", { code: "FG007-266BT", description: "Leaf pattern", material: "polystyrene", photoUrl: "b.jpg" }),
];
const find = (filter: Partial<Parameters<typeof findSamples>[1]>) => findSamples(samples, { text: "", ...filter }).map((s) => s.id);

describe("findSamples", () => {
  it("shows samples with a real picture first", () => {
    expect(find({})).toEqual(["Dark", "Carved", "Plain"]);
  });

  it("finds a code, or words in any order", () => {
    expect(find({ text: "fg006" })).toEqual(["Dark"]);
    expect(find({ text: "leaf carved" })).toEqual(["Carved"]);
    expect(find({ text: "silver" })).toEqual([]);
  });

  it("filters by colour and material", () => {
    expect(find({ colour: "black" })).toEqual(["Plain"]);
    expect(find({ colour: "gold", material: "polystyrene" })).toEqual(["Carved"]);
  });
});
