import type { FrameColour, FrameMaterial, FrameProduct, FrameStyle } from "./catalog-types";
import { startingPrice } from "./mock-catalog";

/*
  Filters and sorting for the /frames page.
  The filters live in the URL (?style=modern&sort=price-asc) so a filtered
  list can be shared as a link. These are plain functions with no React,
  which makes them easy to test.
*/

export const STYLES: FrameStyle[] = ["modern", "classic", "ornate", "minimal"];
export const MATERIALS: FrameMaterial[] = ["wood", "polystyrene", "aluminium"];
export const COLOURS: FrameColour[] = ["gold", "black", "walnut", "natural", "silver", "white"];
export const SORTS = ["featured", "price-asc", "price-desc", "newest"] as const;
export type SortOption = (typeof SORTS)[number];

export type CatalogFilters = {
  style?: FrameStyle;
  material?: FrameMaterial;
  colour?: FrameColour;
  size?: string; // a size id like "12x16"
  sort: SortOption;
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Returns the value only if it is one of the allowed options, so a bad URL cannot break the page. */
function pick<T extends string>(value: string | string[] | undefined, allowed: readonly T[]): T | undefined {
  const text = Array.isArray(value) ? value[0] : value;
  return allowed.find((option) => option === text);
}

/** Reads the filters from the URL query. Unknown values are ignored. */
export function parseFilters(params: SearchParams, sizeIds: readonly string[]): CatalogFilters {
  return {
    style: pick(params.style, STYLES),
    material: pick(params.material, MATERIALS),
    colour: pick(params.colour, COLOURS),
    size: pick(params.size, sizeIds),
    sort: pick(params.sort, SORTS) ?? "featured",
  };
}

/** Turns filters back into a query string, leaving out empty ones and the default sort. */
export function toQueryString(filters: CatalogFilters): string {
  const query = new URLSearchParams();
  if (filters.style) query.set("style", filters.style);
  if (filters.material) query.set("material", filters.material);
  if (filters.colour) query.set("colour", filters.colour);
  if (filters.size) query.set("size", filters.size);
  if (filters.sort !== "featured") query.set("sort", filters.sort);
  const text = query.toString();
  return text ? `?${text}` : "";
}

/** Keeps the frames that match every chosen filter, then sorts them. */
export function filterAndSort(frames: FrameProduct[], filters: CatalogFilters): FrameProduct[] {
  const matches = frames.filter(
    (frame) =>
      (!filters.style || frame.style === filters.style) &&
      (!filters.material || frame.material === filters.material) &&
      (!filters.colour || frame.colour === filters.colour) &&
      (!filters.size || frame.sizes.some((size) => size.id === filters.size)),
  );

  // Copy before sorting: .sort() changes the array it is called on.
  const sorted = [...matches];
  switch (filters.sort) {
    case "price-asc":
      return sorted.sort((a, b) => startingPrice(a) - startingPrice(b));
    case "price-desc":
      return sorted.sort((a, b) => startingPrice(b) - startingPrice(a));
    case "newest":
      return sorted.sort((a, b) => b.addedOn.localeCompare(a.addedOn));
    default:
      // "featured": best sellers first, otherwise keep the catalog order
      return sorted.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
  }
}
