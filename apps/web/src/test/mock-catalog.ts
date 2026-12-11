import type { FrameProduct } from "@framequote/types";

/*
  A small mock catalog for tests only, shaped like the API's responses.
  The real frames live in the API (apps/api/src/catalog/seed-data.ts);
  tests use this so they do not need the API running.
*/

const breaks = [
  { minQty: 1, discountPercent: 0 },
  { minQty: 10, discountPercent: 10 },
];

export const mockCatalog: FrameProduct[] = [
  {
    id: "mld-golden-crystal",
    slug: "golden-crystal",
    name: "Golden Crystal",
    description: "A bright gold moulding with a raised crystal-cut edge.",
    style: "ornate",
    material: "polystyrene",
    colour: "gold",
    finish: "Gloss gold leaf effect",
    faceWidthMm: 45,
    depthMm: 22,
    swatch: { light: "#f1d77a", base: "#c9a227", dark: "#7d6214" },
    sizes: [
      { id: "8x10", label: "8 × 10 in", widthIn: 8, heightIn: 10, pricePaisa: 160000 },
      { id: "12x16", label: "12 × 16 in", widthIn: 12, heightIn: 16, pricePaisa: 224000 },
    ],
    fromPricePaisa: 160000,
    quantityBreaks: breaks,
    bestSeller: true,
    addedOn: "2026-06-12",
  },
  {
    id: "mld-black-matte",
    slug: "black-matte",
    name: "Black Matte",
    description: "A flat black frame with clean square edges.",
    style: "modern",
    material: "wood",
    colour: "black",
    finish: "Matte black paint",
    faceWidthMm: 25,
    depthMm: 18,
    swatch: { light: "#4a4542", base: "#24211f", dark: "#0d0c0b" },
    sizes: [{ id: "8x10", label: "8 × 10 in", widthIn: 8, heightIn: 10, pricePaisa: 124000 }],
    fromPricePaisa: 124000,
    quantityBreaks: breaks,
    bestSeller: false,
    addedOn: "2026-08-20",
  },
];
