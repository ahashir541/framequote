import { glazingRows, hardwareRows, matRows, productRows } from "../catalog/seed-data.js";
import type { Item } from "../prices/items.js";

const STARTER_FRAMES = ["mld-walnut-classic", "mld-black-matte", "mld-golden-crystal"];

/** What a new shop starts with, so its studio works from the first minute. The owner changes, hides or adds to it. */
export const starterItems: Item[] = [
  ...productRows
    .filter((row) => STARTER_FRAMES.includes(row.id))
    .map(({ id, name, description, style, material, colour, finish, faceWidthMm, depthMm, swatch, pricePerFtPaisa }) => ({
      kind: "frame" as const,
      sku: id,
      name,
      description,
      style,
      material,
      colour,
      finish,
      faceWidthMm,
      depthMm,
      hex: swatch.base,
      pricePaisa: pricePerFtPaisa,
      active: true,
    })),
  ...matRows.map((r) => ({ kind: "mat" as const, sku: r.id, name: r.name, hex: r.hex, pricePaisa: r.pricePerSqftPaisa, active: r.active })),
  ...glazingRows.map((r) => ({ kind: "glass" as const, sku: r.id, name: r.name, description: r.description, pricePaisa: r.pricePerSqftPaisa, active: r.active })),
  ...hardwareRows.map((r) => ({ kind: "hanging" as const, sku: r.id, name: r.name, pricePaisa: r.feePaisa, active: r.active })),
];
