import type { FrameProduct, FrameSize, QuantityBreak } from "@framequote/types";

/*
  STUB DATA until task H2 (#4) adds the Supabase tables and supabase/seed.sql.
  It has the same shape the database rows will have: prices in paisa,
  lengths in millimetres, an "active" flag, and wholesale prices that the
  public API must never send. When H2 is merged, only source.ts changes.
*/

/** A size row as stored: the public retail price plus a private wholesale price. */
export type SizeRow = FrameSize & { wholesalePricePaisa: number };

/** A product row as stored. The API turns it into a public FrameProduct. */
export type ProductRow = Omit<FrameProduct, "sizes" | "fromPricePaisa"> & {
  sizes: SizeRow[];
  pricePerFtPaisa: number; // moulding price, used by the studio and pricing
  active: boolean; // inactive rows are hidden from the public catalog
};

export const STANDARD_SIZES = [
  { id: "8x10", widthIn: 8, heightIn: 10 },
  { id: "12x16", widthIn: 12, heightIn: 16 },
  { id: "16x20", widthIn: 16, heightIn: 20 },
  { id: "20x30", widthIn: 20, heightIn: 30 },
  { id: "24x36", widthIn: 24, heightIn: 36 },
].map((size) => ({ ...size, label: `${size.widthIn} × ${size.heightIn} in` }));

/** Retail price of one ready-made size. It grows with the perimeter (more moulding), rounded to Rs 10. */
export function retailPaisa(size: { widthIn: number; heightIn: number }, pricePerFtPaisa: number): number {
  const perimeterIn = 2 * (size.widthIn + size.heightIn);
  return Math.round((450 + (perimeterIn * pricePerFtPaisa) / 1000) / 10) * 1000;
}

/** Builds the size list for one frame. Wholesale is 80% of retail. */
function sizes(rupeesPerInch: number, largestSizeId: string): SizeRow[] {
  const lastIndex = STANDARD_SIZES.findIndex((size) => size.id === largestSizeId);
  return STANDARD_SIZES.slice(0, lastIndex + 1).map((size) => {
    const pricePaisa = retailPaisa(size, rupeesPerInch * 1000);
    return { ...size, pricePaisa, wholesalePricePaisa: pricePaisa * 0.8 };
  });
}

// Must match the retail rows of price_tiers in supabase/seed.sql (a test checks this).
const RETAIL_BREAKS: QuantityBreak[] = [
  { minQty: 1, discountPercent: 0 },
  { minQty: 5, discountPercent: 5 },
  { minQty: 10, discountPercent: 8 },
];

export const productRows: ProductRow[] = [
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
    pricePerFtPaisa: 32000,
    sizes: sizes(32, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-06-12",
    active: true,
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
    pricePerFtPaisa: 30000,
    sizes: sizes(30, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-03-02",
    active: true,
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
    pricePerFtPaisa: 22000,
    sizes: sizes(22, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-08-20",
    active: true,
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
    pricePerFtPaisa: 34000,
    sizes: sizes(34, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-05-15",
    active: true,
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
    pricePerFtPaisa: 26000,
    sizes: sizes(26, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-09-01",
    active: true,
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
    pricePerFtPaisa: 28000,
    sizes: sizes(28, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-10-10",
    active: true,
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
    pricePerFtPaisa: 48000,
    sizes: sizes(48, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-02-18",
    active: true,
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
    pricePerFtPaisa: 24000,
    sizes: sizes(24, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: true,
    addedOn: "2026-11-05",
    active: true,
  },
  {
    id: "mld-ayat-e-karima",
    slug: "ayat-e-karima",
    name: "Ayat-e-Karima Gold",
    description: "Brushed gold with plain corner plates and a slim gold inner frame. The photo shows it around Ayat-e-Karima calligraphy. You can also frame your own picture.",
    style: "ornate",
    material: "polystyrene",
    colour: "gold",
    finish: "Brushed gold, corner plates",
    faceWidthMm: 45,
    depthMm: 25,
    swatch: { light: "#f3d98b", base: "#c99a2e", dark: "#80601a" },
    pricePerFtPaisa: 32000,
    sizes: sizes(32, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-12-14",
    active: true,
    photoUrl: "/art/frames/ayat-e-karima.jpg", // in apps/web/public
  },
  {
    id: "mld-mashallah",
    slug: "mashallah",
    name: "Mashallah Gold",
    description: "A polished gold double frame with a white border between the two. The photo shows it around Mashallah calligraphy. You can also frame your own picture.",
    style: "ornate",
    material: "polystyrene",
    colour: "gold",
    finish: "Polished gold, double frame",
    faceWidthMm: 45,
    depthMm: 25,
    swatch: { light: "#f3d98b", base: "#c99a2e", dark: "#80601a" },
    pricePerFtPaisa: 32000,
    sizes: sizes(32, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-12-14",
    active: true,
    photoUrl: "/art/frames/mashallah.jpg", // in apps/web/public
  },
  {
    id: "mld-lauh-e-qurani",
    slug: "lauh-e-qurani",
    name: "Lauh-e-Qurani Gold",
    description: "A wide gold frame with corner plates, made for long wall pieces. The photo shows it around Lauh-e-Qurani calligraphy. You can also frame your own picture.",
    style: "ornate",
    material: "polystyrene",
    colour: "gold",
    finish: "Satin gold, corner plates",
    faceWidthMm: 45,
    depthMm: 25,
    swatch: { light: "#f3d98b", base: "#c99a2e", dark: "#80601a" },
    pricePerFtPaisa: 32000,
    sizes: sizes(32, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-12-14",
    active: true,
    photoUrl: "/art/frames/lauh-e-qurani.jpg", // in apps/web/public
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
    pricePerFtPaisa: 36000,
    sizes: sizes(36, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-07-22",
    active: true,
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
    pricePerFtPaisa: 20000,
    sizes: sizes(20, "16x20"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-11-28",
    active: true,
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
    pricePerFtPaisa: 27000,
    sizes: sizes(27, "20x30"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-10-30",
    active: true,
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
    pricePerFtPaisa: 44000,
    sizes: sizes(44, "24x36"),
    quantityBreaks: RETAIL_BREAKS,
    bestSeller: false,
    addedOn: "2026-04-09",
    active: true,
  },
  {
    // Discontinued: kept in the table for old orders, hidden from the shop.
    id: "mld-old-teak",
    slug: "old-teak",
    name: "Old Teak",
    description: "A discontinued teak moulding.",
    style: "classic",
    material: "wood",
    colour: "natural",
    finish: "Oiled teak",
    faceWidthMm: 30,
    depthMm: 20,
    swatch: { light: "#b8875a", base: "#8a5f3a", dark: "#4f3420" },
    quantityBreaks: RETAIL_BREAKS,
    pricePerFtPaisa: 30000,
    sizes: sizes(30, "16x20"),
    bestSeller: false,
    addedOn: "2025-01-10",
    active: false,
  },
];

export type MatRow = { id: string; name: string; hex: string; pricePerSqftPaisa: number; active: boolean; photoUrl?: string };
export type GlazingRow = { id: string; name: string; description: string; pricePerSqftPaisa: number; active: boolean };
export type HardwareRow = { id: string; name: string; feePaisa: number; active: boolean };
export type PictureRow = { id: string; name: string; photoUrl: string; active: boolean };

export const matRows: MatRow[] = [
  { id: "mat-ivory", name: "Ivory", hex: "#f4efe3", pricePerSqftPaisa: 18000, active: true },
  { id: "mat-white", name: "Bright white", hex: "#ffffff", pricePerSqftPaisa: 18000, active: true },
  { id: "mat-black", name: "Black core", hex: "#1f1a17", pricePerSqftPaisa: 22000, active: true },
  { id: "mat-sage", name: "Sage green", hex: "#a7b49b", pricePerSqftPaisa: 22000, active: true },
];

export const glazingRows: GlazingRow[] = [
  { id: "glz-clear", name: "Clear glass", description: "Standard 2 mm float glass.", pricePerSqftPaisa: 25000, active: true },
  { id: "glz-anti-glare", name: "Anti-glare glass", description: "Cuts reflections from windows and lamps.", pricePerSqftPaisa: 45000, active: true },
  { id: "glz-uv-acrylic", name: "UV acrylic", description: "Light, shatter-proof and blocks 99% of UV.", pricePerSqftPaisa: 65000, active: true },
  { id: "glz-none", name: "No glazing", description: "For canvas and textured art.", pricePerSqftPaisa: 0, active: true },
];

export const hardwareRows: HardwareRow[] = [
  { id: "hw-wall-hook", name: "Wall hook and D-rings", feePaisa: 15000, active: true },
  { id: "hw-table-stand", name: "Table stand (up to 12 × 16 in)", feePaisa: 20000, active: true },
  { id: "hw-security", name: "Security hangers", feePaisa: 35000, active: false },
];
