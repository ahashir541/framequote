import { describe, expect, it } from "vitest";
import { parseFilters, toQueryString } from "./catalog-filters";

describe("parseFilters", () => {
  it("reads valid filters from the URL", () => {
    expect(parseFilters({ style: "modern", colour: "black", size: "12x16", sort: "newest", page: "2" })).toEqual({
      style: "modern",
      material: undefined,
      colour: "black",
      size: "12x16",
      sort: "newest",
      page: 2,
    });
  });

  it("ignores unknown values and uses the defaults", () => {
    expect(parseFilters({ style: "spaceship", size: "big", sort: "cheapest", page: "-3" })).toEqual({
      style: undefined,
      material: undefined,
      colour: undefined,
      size: undefined,
      sort: "featured",
      page: 1,
    });
  });

  it("takes the first value when a key appears twice", () => {
    expect(parseFilters({ material: ["wood", "aluminium"] }).material).toBe("wood");
  });
});

describe("toQueryString", () => {
  it("leaves out empty filters, the default sort and page 1", () => {
    expect(toQueryString({ sort: "featured", page: 1 })).toBe("");
    expect(toQueryString({ material: "wood", sort: "price-asc", page: 1 })).toBe("?material=wood&sort=price-asc");
  });

  it("round-trips through parseFilters", () => {
    const filters = { style: "classic", colour: "walnut", size: "8x10", sort: "price-desc", page: 3 } as const;
    const params = Object.fromEntries(new URLSearchParams(toQueryString({ ...filters })));
    expect(parseFilters(params)).toEqual({ ...filters, material: undefined });
  });
});
