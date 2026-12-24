import type { CatalogSort, FrameColour, FrameMaterial, FrameProduct, FrameStyle } from "@framequote/types";
import type { ProductRow } from "./seed-data.js";

/*
  Pure functions for the catalog: turn a stored row into the public shape,
  and filter, sort and paginate a list. No Express here, so they are easy to test.
*/

export const STYLES = ["modern", "classic", "ornate", "minimal"] as const satisfies readonly FrameStyle[];
export const MATERIALS = ["wood", "polystyrene", "aluminium"] as const satisfies readonly FrameMaterial[];
export const COLOURS = ["gold", "black", "walnut", "natural", "silver", "white"] as const satisfies readonly FrameColour[];
export const SORTS = ["featured", "price-asc", "price-desc", "newest"] as const satisfies readonly CatalogSort[];

export type ProductQuery = {
  style?: FrameStyle;
  material?: FrameMaterial;
  colour?: FrameColour;
  size?: string;
  sort: CatalogSort;
  page: number;
  pageSize: number;
};

/**
 * Builds the public product. We copy each allowed field by name instead of
 * deleting private ones, so a new private column can never leak by accident.
 * Wholesale prices and the moulding cost per foot stay on the server.
 */
export function toPublicProduct(row: ProductRow): FrameProduct {
  const sizes = row.sizes.map((size) => ({
    id: size.id,
    label: size.label,
    widthIn: size.widthIn,
    heightIn: size.heightIn,
    pricePaisa: size.pricePaisa,
  }));
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    style: row.style,
    material: row.material,
    colour: row.colour,
    finish: row.finish,
    faceWidthMm: row.faceWidthMm,
    depthMm: row.depthMm,
    swatch: row.swatch,
    sizes,
    fromPricePaisa: Math.min(...sizes.map((size) => size.pricePaisa)),
    quantityBreaks: row.quantityBreaks,
    bestSeller: row.bestSeller,
    addedOn: row.addedOn,
    code: row.code,
    photoUrl: row.photoUrl,
    stripUrl: row.stripUrl,
    drawingUrl: row.drawingUrl,
  };
}

/** Filters, sorts and cuts out one page. Only active rows are ever returned. */
export function queryProducts(rows: ProductRow[], query: ProductQuery) {
  const matches = rows
    .filter((row) => row.active)
    .filter(
      (row) =>
        (!query.style || row.style === query.style) &&
        (!query.material || row.material === query.material) &&
        (!query.colour || row.colour === query.colour) &&
        (!query.size || row.sizes.some((size) => size.id === query.size)),
    )
    .map(toPublicProduct);

  switch (query.sort) {
    case "price-asc":
      matches.sort((a, b) => a.fromPricePaisa - b.fromPricePaisa);
      break;
    case "price-desc":
      matches.sort((a, b) => b.fromPricePaisa - a.fromPricePaisa);
      break;
    case "newest":
      matches.sort((a, b) => b.addedOn.localeCompare(a.addedOn));
      break;
    default:
      // "featured": best sellers first, otherwise keep the stored order
      matches.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
  }

  const total = matches.length;
  const start = (query.page - 1) * query.pageSize;
  return {
    items: matches.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}
