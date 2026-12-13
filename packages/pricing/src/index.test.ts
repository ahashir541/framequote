import { describe, expect, it } from "vitest";
import { inchesToMm, mmToInches } from "./index";

describe("unit conversion", () => {
  it("converts inches to millimetres and back", () => {
    expect(inchesToMm(1)).toBe(25.4);
    expect(mmToInches(254)).toBe(10);
  });
});
