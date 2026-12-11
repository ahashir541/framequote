import type { FrameProduct, FrameSize, QuantityBreak } from "./catalog-types";

/*
  Mock catalog used until the real API exists (task I3).
  The data looks like what the database will hold: prices in paisa, lengths in mm.
*/

// Standard ready-made sizes, in inches.
const STANDARD_SIZES = [
  { id: "8x10", widthIn: 8, heightIn: 10 },
  { id: "12x16", widthIn: 12, heightIn: 16 },
  { id: "16x20", widthIn: 16, heightIn: 20 },
  { id: "20x30", widthIn: 20, heightIn: 30 },
  { id: "24x36", widthIn: 24, heightIn: 36 },
] as const;

export const SIZE_OPTIONS = STANDARD_SIZES.map((size) => ({
  id: size.id,
  label: `${size.widthIn} × ${size.heightIn} in`,
}));

/**
 * Builds the size list for one frame. The price grows with the frame's
 * perimeter (more moulding) and is rounded to the nearest Rs 10.
 * Only used for mock data: the real price comes from packages/pricing (H3).
 */
function sizes(rupeesPerInch: number, largestSizeId: string): FrameSize[] {
  const lastIndex = STANDARD_SIZES.findIndex((size) => size.id === largestSizeId);
  return STANDARD_SIZES.slice(0, lastIndex + 1).map((size) => {
    const perimeterIn = 2 * (size.widthIn + size.heightIn);
    const rupees = Math.round((450 + perimeterIn * rupeesPerInch) / 10) * 10;
    return {
      id: size.id,
      label: `${size.widthIn} × ${size.heightIn} in`,
      widthIn: size.widthIn,
      heightIn: size.heightIn,
      pricePaisa: rupees * 100,
    };
  });
}

const RETAIL_BREAKS: QuantityBreak[] = [
  { minQty: 1, discountPercent: 0 },
  { minQty: 5, discountPercent: 5 },
  { minQty: 10, discountPercent: 10 },
  { minQty: 25, discountPercent: 15 },
];

export const mockCatalog: FrameProduct[] = [
  {
    id: "mld-golden-crystal",
    slug: "golden-crystal",
    name: "Golden Crystal",
    description: "A bright gold moulding with a raised crystal-cut edge. Our most popular choice for wedding photos.",
    style: "ornate",
    material: "polystyrene",
    colour: "gold",
    finish: "Gloss gold leaf effect",
    faceWidthMm: 45,
    depthMm: 22,
    swatch: { light: "#f1d77a", base: "#c9a227", dark: "#7d6214" },
    sizes: sizes(32, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-06-12",
  },
  {
    id: "mld-walnut-classic",
    slug: "walnut-classic",
    name: "Walnut Classic",
    description: "Solid wood with a deep walnut stain and a soft rounded profile. Warm and timeless for family portraits.",
    style: "classic",
    material: "wood",
    colour: "walnut",
    finish: "Satin walnut stain",
    faceWidthMm: 32,
    depthMm: 20,
    swatch: { light: "#8a5a40", base: "#5b3a29", dark: "#2f1d14" },
    sizes: sizes(30, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-03-02",
  },
  {
    id: "mld-black-matte",
    slug: "black-matte",
    name: "Black Matte",
    description: "A flat black frame with clean square edges. Lets posters, prints and certificates take centre stage.",
    style: "modern",
    material: "wood",
    colour: "black",
    finish: "Matte black paint",
    faceWidthMm: 25,
    depthMm: 18,
    swatch: { light: "#4a4542", base: "#24211f", dark: "#0d0c0b" },
    sizes: sizes(22, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-08-20",
  },
  {
    id: "mld-sheesham-natural",
    slug: "sheesham-natural",
    name: "Sheesham Natural",
    description: "Local sheesham wood with the grain left visible under a clear coat. Each piece is slightly different.",
    style: "classic",
    material: "wood",
    colour: "natural",
    finish: "Clear lacquer on sheesham",
    faceWidthMm: 38,
    depthMm: 22,
    swatch: { light: "#d2a679", base: "#a87a4f", dark: "#6b4a2c" },
    sizes: sizes(34, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-05-15",
  },
  {
    id: "mld-silver-line",
    slug: "silver-line",
    name: "Silver Line",
    description: "A slim brushed aluminium profile. Light, strong and ideal for modern prints and office walls.",
    style: "minimal",
    material: "aluminium",
    colour: "silver",
    finish: "Brushed silver anodised",
    faceWidthMm: 12,
    depthMm: 25,
    swatch: { light: "#e4e6e8", base: "#a9adb1", dark: "#5f6367" },
    sizes: sizes(26, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-09-01",
  },
  {
    id: "mld-ivory-gallery",
    slug: "ivory-gallery",
    name: "Ivory Gallery",
    description: "A wide off-white wooden frame in the gallery style. Bright and calm around paintings and calligraphy.",
    style: "minimal",
    material: "wood",
    colour: "white",
    finish: "Soft ivory paint",
    faceWidthMm: 40,
    depthMm: 24,
    swatch: { light: "#ffffff", base: "#ece5d8", dark: "#bdb2a0" },
    sizes: sizes(28, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-10-10",
  },
  {
    id: "mld-shalimar-ornate",
    slug: "shalimar-ornate",
    name: "Shalimar Ornate",
    description: "Carved floral corners in antique gold, inspired by Mughal garden patterns. Made for calligraphy and art.",
    style: "ornate",
    material: "wood",
    colour: "gold",
    finish: "Antique gold with dark wash",
    faceWidthMm: 65,
    depthMm: 30,
    swatch: { light: "#d9bc6a", base: "#a8842c", dark: "#5c4612" },
    sizes: sizes(48, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-02-18",
  },
  {
    id: "mld-charcoal-slim",
    slug: "charcoal-slim",
    name: "Charcoal Slim",
    description: "A thin charcoal aluminium frame for a modern, almost frameless look. Good for photo walls.",
    style: "modern",
    material: "aluminium",
    colour: "black",
    finish: "Charcoal powder coat",
    faceWidthMm: 10,
    depthMm: 22,
    swatch: { light: "#5d5f62", base: "#36383b", dark: "#18191b" },
    sizes: sizes(24, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-11-05",
  },
  {
    id: "mld-rosewood-heritage",
    slug: "rosewood-heritage",
    name: "Rosewood Heritage",
    description: "A stepped rosewood profile with a thin gold inner lip. A formal frame for degrees and awards.",
    style: "classic",
    material: "wood",
    colour: "walnut",
    finish: "Rosewood stain with gold lip",
    faceWidthMm: 42,
    depthMm: 24,
    swatch: { light: "#7a3f2e", base: "#552719", dark: "#2a120b" },
    sizes: sizes(36, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-07-22",
  },
  {
    id: "mld-white-float",
    slug: "white-float",
    name: "White Float",
    description: "A white box frame that makes the artwork look like it floats. Light polystyrene, easy to hang.",
    style: "modern",
    material: "polystyrene",
    colour: "white",
    finish: "Smooth white",
    faceWidthMm: 20,
    depthMm: 35,
    swatch: { light: "#ffffff", base: "#f2f0ec", dark: "#c9c4bb" },
    sizes: sizes(20, "16x20"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-11-28",
  },
  {
    id: "mld-champagne-bevel",
    slug: "champagne-bevel",
    name: "Champagne Bevel",
    description: "A soft champagne-gold aluminium frame with a bevelled edge. Elegant without being heavy.",
    style: "minimal",
    material: "aluminium",
    colour: "gold",
    finish: "Brushed champagne",
    faceWidthMm: 15,
    depthMm: 20,
    swatch: { light: "#efe0b8", base: "#cdb57c", dark: "#8a7442" },
    sizes: sizes(27, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-10-30",
  },
  {
    id: "mld-ebony-baroque",
    slug: "ebony-baroque",
    name: "Ebony Baroque",
    description: "A wide black baroque frame with raised scrolls. A dramatic choice for mirrors and large portraits.",
    style: "ornate",
    material: "polystyrene",
    colour: "black",
    finish: "Black with silver rub",
    faceWidthMm: 70,
    depthMm: 32,
    swatch: { light: "#55524f", base: "#26211e", dark: "#0b0908" },
    sizes: sizes(44, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-04-09",
  },
];

/** Finds one frame by its URL slug, or undefined if there is none. */
export function getFrameBySlug(slug: string): FrameProduct | undefined {
  return mockCatalog.find((frame) => frame.slug === slug);
}

/** The cheapest size of a frame, shown as "From Rs ..." on cards. */
export function startingPrice(frame: FrameProduct): number {
  return Math.min(...frame.sizes.map((size) => size.pricePaisa));
}
