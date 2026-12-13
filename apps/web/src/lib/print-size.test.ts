import { describe, expect, test } from "vitest";
import { checkPicture, fromUnit, isValidSize, sizeLabel, toUnit } from "./print-size";

describe("inches and centimetres", () => {
  test("changes the unit and back without changing the size", () => {
    expect(toUnit(16, "cm")).toBe(40.64);
    for (const typed of [10.2, 40, 40.25, 152.4]) expect(toUnit(fromUnit(typed, "cm"), "cm")).toBe(typed);
  });

  test("writes the size in the picked unit", () => {
    expect(sizeLabel(16, 20, "in")).toBe("16 × 20 in");
    expect(sizeLabel(16, 20, "cm")).toBe("40.6 × 50.8 cm");
  });

  test("allows 4 to 60 inches", () => {
    expect([3.9, 4, 60, 60.1].map(isValidSize)).toEqual([false, true, true, false]);
    expect(isValidSize(fromUnit(152.4, "cm"))).toBe(true);
  });
});

describe("checkPicture", () => {
  test("150 DPI is good, 149 is a warning, 99 is blocked", () => {
    expect(checkPicture({ width: 1500, height: 1500 }, 10, 10).level).toBe("good");
    expect(checkPicture({ width: 1499, height: 1500 }, 10, 10)).toMatchObject({ level: "warning", dpi: 149 });
    expect(checkPicture({ width: 1000, height: 1000 }, 10, 10).level).toBe("warning");
    expect(checkPicture({ width: 999, height: 1500 }, 10, 10)).toMatchObject({ level: "blocked", dpi: 99 });
  });

  test("the largest size it suggests is never blocked", () => {
    const picture = { width: 1234, height: 877 };
    const { largest } = checkPicture(picture, 40, 30);
    expect(largest).toEqual({ widthIn: 12, heightIn: 8 });
    expect(checkPicture(picture, largest!.widthIn, largest!.heightIn).level).not.toBe("blocked");
  });

  test("suggests nothing when the picture is too small for every frame", () => {
    expect(checkPicture({ width: 300, height: 300 }, 8, 10)).toMatchObject({ level: "blocked", largest: undefined });
  });
});
