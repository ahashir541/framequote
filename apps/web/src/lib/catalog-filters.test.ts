import { describe, expect, it } from "vitest";
import { filterAndSort, parseFilters, toQueryString } from "./catalog-filters";
import { mockCatalog, SIZE_OPTIONS, startingPrice } from "./mock-catalog";

const sizeIds = SIZE_OPTIONS.map((size) => size.id);

describe("parseFilters", () => {
  it("reads valid filters from the URL", () => {
    expect(parseFilters({ style: "modern", colour: "black", size: "12x16", sort: "newest" }, sizeIds)).toEqual({
      style: "modern",
      material: undefined,
      colour: "black",
      size: "12x16",
      sort: "newest",
    });
  });

  it("ignores unknown values and defaults the sort to featured", () => {
    const filters = parseFilters({ style: "spaceship", size: "99x99", sort: "cheapest" }, sizeIds);
    expect(filters).toEqual({ style: undefined, material: undefined, colour: undefined, size: undefined, sort: "featured" });
  });
});

describe("toQueryString", () => {
  it("leaves out empty filters and the default sort", () => {
    expect(toQueryString({ sort: "featured" })).toBe("");
    expect(toQueryString({ material: "wood", sort: "price-asc" })).toBe("?material=wood&sort=price-asc");
  });

  it("round-trips through parseFilters", () => {
    const filters = { style: "classic", colour: "walnut", size: "8x10", sort: "price-desc" } as const;
    const params = Object.fromEntries(new URLSearchParams(toQueryString({ ...filters })));
    expect(parseFilters(params, sizeIds)).toEqual({ ...filters, material: undefined });
  });
});

describe("filterAndSort", () => {
  it("returns every frame when no filter is set", () => {
    expect(filterAndSort(mockCatalog, { sort: "featured" })).toHaveLength(mockCatalog.length);
  });

  it("keeps only frames that match every filter", () => {
    const result = filterAndSort(mockCatalog, { material: "wood", colour: "gold", sort: "featured" });
    expect(result.map((frame) => frame.slug)).toEqual(["shalimar-ornate"]);
  });

  it("filters by an available size", () => {
    const result = filterAndSort(mockCatalog, { size: "24x36", sort: "featured" });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((frame) => frame.sizes.some((size) => size.id === "24x36"))).toBe(true);
    expect(result.some((frame) => frame.slug === "white-float")).toBe(false); // only goes up to 16x20
  });

  it("sorts by starting price, low to high and high to low", () => {
    const low = filterAndSort(mockCatalog, { sort: "price-asc" }).map(startingPrice);
    const high = filterAndSort(mockCatalog, { sort: "price-desc" }).map(startingPrice);
    expect(low).toEqual([...low].sort((a, b) => a - b));
    expect(high).toEqual([...low].reverse());
  });

  it("sorts newest first", () => {
    const dates = filterAndSort(mockCatalog, { sort: "newest" }).map((frame) => frame.addedOn);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("does not change the original catalog order", () => {
    const before = mockCatalog.map((frame) => frame.id);
    filterAndSort(mockCatalog, { sort: "price-desc" });
    expect(mockCatalog.map((frame) => frame.id)).toEqual(before);
  });
});
