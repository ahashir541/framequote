import { describe, expect, it } from "vitest";
import type { OrderStage } from "./index";

describe("types", () => {
  it("accepts a valid order stage", () => {
    const stage: OrderStage = "confirmed";
    expect(stage).toBe("confirmed");
  });
});
