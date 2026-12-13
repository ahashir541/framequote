import type { CatalogSort, FrameColour, FrameMaterial, FrameStyle } from "@framequote/types";

/*
  Filters for the /frames page. They live in the URL (?style=modern&sort=price-asc)
  so a filtered list can be shared as a link. The API does the actual filtering;
  these helpers only read the URL safely and write it back.
*/

export const STYLES: FrameStyle[] = ["modern", "classic", "ornate", "minimal"];
export const MATERIALS: FrameMaterial[] = ["wood", "polystyrene", "aluminium"];
export const COLOURS: FrameColour[] = ["gold", "black", "walnut", "natural", "silver", "white"];
export const SORTS: CatalogSort[] = ["featured", "price-asc", "price-desc", "newest"];

export type CatalogFilters = {
  style?: FrameStyle;
  material?: FrameMaterial;
  colour?: FrameColour;
  size?: string; // a size id like "12x16"
  sort: CatalogSort;
  page: number;
  pageSize?: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Returns the value only if it is one of the allowed options, so a bad URL cannot break the page. */
function pick<T extends string>(value: string | string[] | undefined, allowed: readonly T[]): T | undefined {
  const text = Array.isArray(value) ? value[0] : value;
  return allowed.find((option) => option === text);
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads the filters from the URL query. Unknown or badly written values are ignored. */
export function parseFilters(params: SearchParams): CatalogFilters {
  const size = first(params.size);
  const page = Number(first(params.page));
  return {
    style: pick(params.style, STYLES),
    material: pick(params.material, MATERIALS),
    colour: pick(params.colour, COLOURS),
    size: size && /^\d{1,2}x\d{1,2}$/.test(size) ? size : undefined,
    sort: pick(params.sort, SORTS) ?? "featured",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Turns filters back into a query string, leaving out empty values and defaults. */
export function toQueryString(filters: CatalogFilters): string {
  const query = new URLSearchParams();
  if (filters.style) query.set("style", filters.style);
  if (filters.material) query.set("material", filters.material);
  if (filters.colour) query.set("colour", filters.colour);
  if (filters.size) query.set("size", filters.size);
  if (filters.sort !== "featured") query.set("sort", filters.sort);
  if (filters.page > 1) query.set("page", String(filters.page));
  if (filters.pageSize) query.set("pageSize", String(filters.pageSize));
  const text = query.toString();
  return text ? `?${text}` : "";
}
