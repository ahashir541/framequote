import type { FrameColour, FrameMaterial, FrameStyle } from "@framequote/types";
import type { CatalogSource } from "../catalog/source.js";
import { STANDARD_SIZES, retailPaisa, type ProductRow } from "../catalog/seed-data.js";

export const ITEM_KINDS = ["frame", "mat", "glass", "hanging", "picture"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** Something the admin manages. Pictures have no price. Only frames have the last group of fields. */
export type Item = {
  kind: ItemKind;
  sku: string;
  name: string;
  active: boolean;
  pricePaisa?: number;
  photoUrl?: string;
  stripUrl?: string | null; // a strip of the real wood, for the preview. null removes it.
  drawingUrl?: string; // the side of the moulding, with its sizes
  code?: string; // the supplier's code, e.g. FG006-360S
  hex?: string;
  description?: string;
  faceWidthMm?: number;
  depthMm?: number;
  material?: FrameMaterial;
  colour?: FrameColour;
  style?: FrameStyle;
  finish?: string;
  addedOn?: string;
};

/** A saved row for one of the first materials may hold only the fields that changed. */
export type SavedItem = Pick<Item, "kind" | "sku"> & Partial<Item>;

/** Mixes a colour with white (amount > 0) or black (amount < 0), for the light and dark sides of a frame. */
function shade(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const part = (i: number) => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return `#${part(1)}${part(3)}${part(5)}`;
}

/** Puts the saved values over a row. Fields with no saved value stay as they are. */
const withChanges = <T extends object>(row: T, changes: Partial<T>): T => ({
  ...row,
  ...Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined)),
});

const sizesFor = (pricePerFtPaisa: number) =>
  STANDARD_SIZES.map((size) => {
    const pricePaisa = retailPaisa(size, pricePerFtPaisa);
    return { ...size, pricePaisa, wholesalePricePaisa: pricePaisa * 0.8 };
  });

const swatchFor = (hex: string) => ({ light: shade(hex, 0.3), base: hex, dark: shade(hex, -0.45) });

/** Turns a frame the admin added into a catalog row. */
function newFrame(item: SavedItem): ProductRow {
  return {
    id: item.sku,
    slug: item.sku.replace(/^mld-/, ""),
    name: item.name!,
    description: item.description ?? "",
    style: item.style ?? "classic",
    material: item.material!,
    colour: item.colour!,
    finish: item.finish ?? "",
    faceWidthMm: item.faceWidthMm!,
    depthMm: item.depthMm!,
    swatch: swatchFor(item.hex ?? "#888888"),
    pricePerFtPaisa: item.pricePaisa!,
    sizes: sizesFor(item.pricePaisa!),
    quantityBreaks: [],
    bestSeller: false,
    addedOn: item.addedOn ?? new Date().toISOString().slice(0, 10),
    active: item.active!,
    photoUrl: item.photoUrl,
    stripUrl: item.stripUrl ?? undefined,
    drawingUrl: item.drawingUrl,
    code: item.code,
  };
}

/**
 * The catalog the website uses: the first materials from the code, changed by what is saved,
 * followed by everything the admin added.
 */
export function withSavedItems(
  source: CatalogSource,
  store: { items(): Promise<SavedItem[]>; charges(): Promise<{ discounts: { minQty: number; discountPct: number }[] }> },
): CatalogSource {
  async function merge<T extends { id: string }>(kind: ItemKind, first: Promise<T[]>, change: (row: T, saved: SavedItem) => T, create: (saved: SavedItem) => T) {
    const [rows, all] = await Promise.all([first, store.items()]);
    const saved = new Map(all.filter((item) => item.kind === kind).map((item) => [item.sku, item]));
    const changed = rows.map((row) => {
      const item = saved.get(row.id);
      saved.delete(row.id);
      return item ? change(row, item) : row;
    });
    return [...changed, ...[...saved.values()].map(create)];
  }

  return {
    async listProducts() {
      const [rows, { discounts }] = await Promise.all([
        merge(
          "frame",
          source.listProducts(),
          (row, item) => {
            const { name, description, style, material, colour, finish, faceWidthMm, depthMm, active, photoUrl, drawingUrl, code, hex } = item;
            const stripUrl = item.stripUrl ?? undefined;
            const next = withChanges(row, { name, description, style, material, colour, finish, faceWidthMm, depthMm, active, photoUrl, stripUrl, drawingUrl, code });
            if (hex && hex !== row.swatch.base) next.swatch = swatchFor(hex);
            if (item.pricePaisa === undefined || item.pricePaisa === row.pricePerFtPaisa) return next;
            // The ready-made sizes are priced from the same per-foot price.
            const sizes = row.sizes.map((size) => {
              const pricePaisa = retailPaisa(size, item.pricePaisa!);
              return { ...size, pricePaisa, wholesalePricePaisa: pricePaisa * 0.8 };
            });
            return { ...next, pricePerFtPaisa: item.pricePaisa, sizes };
          },
          newFrame,
        ),
        store.charges(),
      ]);
      const quantityBreaks = [{ minQty: 1, discountPercent: 0 }, ...discounts.map((d) => ({ minQty: d.minQty, discountPercent: d.discountPct }))];
      return rows.map((row) => ({ ...row, quantityBreaks }));
    },
    listMats: () =>
      merge(
        "mat",
        source.listMats(),
        (row, { name, hex, active, pricePaisa, photoUrl }) => withChanges(row, { name, hex, active, pricePerSqftPaisa: pricePaisa, photoUrl }),
        (item) => ({ id: item.sku, name: item.name!, hex: item.hex ?? "#ffffff", pricePerSqftPaisa: item.pricePaisa!, active: item.active!, photoUrl: item.photoUrl }),
      ),
    listGlazing: () =>
      merge(
        "glass",
        source.listGlazing(),
        (row, { name, description, active, pricePaisa }) => withChanges(row, { name, description, active, pricePerSqftPaisa: pricePaisa }),
        (item) => ({ id: item.sku, name: item.name!, description: item.description ?? "", pricePerSqftPaisa: item.pricePaisa!, active: item.active! }),
      ),
    listHardware: () =>
      merge(
        "hanging",
        source.listHardware(),
        (row, { name, active, pricePaisa }) => withChanges(row, { name, active, feePaisa: pricePaisa }),
        (item) => ({ id: item.sku, name: item.name!, feePaisa: item.pricePaisa!, active: item.active! }),
      ),
    async listPictures() {
      const items = await store.items();
      return items
        .filter((item) => item.kind === "picture")
        .map((item) => ({ id: item.sku, name: item.name!, photoUrl: item.photoUrl!, active: item.active! }));
    },
  };
}
