/*
  Real public-domain paintings. Where each file comes from: docs/ART_SOURCES.md.
  Customers can frame one of these, or upload their own picture.
*/
export type Artwork = { id: string; title: string; artist: string };

export const ARTWORKS: Artwork[] = [
  { id: "3c27b499-af56-f0d5-93b5-a7f2f1ad5813", title: "Water Lilies", artist: "Claude Monet" },
  { id: "6644829f-f292-c5c4-a73c-0356a6fdbf0d", title: "The Bedroom", artist: "Vincent van Gogh" },
  { id: "2d484387-2509-5e8e-2c43-22f9981972eb", title: "A Sunday on La Grande Jatte", artist: "Georges Seurat" },
  { id: "a38e2828-ec6f-ece1-a30f-70243449197b", title: "Stacks of Wheat", artist: "Claude Monet" },
  { id: "fa5aaa98-8095-07d6-3b7d-3dfccc518191", title: "The Poet's Garden", artist: "Vincent van Gogh" },
  { id: "b0effb1c-ff23-bbaa-f809-9fd94e31c1a0", title: "Cliff Walk at Pourville", artist: "Claude Monet" },
  { id: "caf4fa39-e2e8-344a-542c-2d9a03ec9d4b", title: "Seascape", artist: "Pierre-Auguste Renoir" },
  { id: "1de73bb7-52d6-e099-f4e1-763e201e78fa", title: "The Water Fan", artist: "Winslow Homer" },
];

/** Calligraphy supplied by the shop. It is wide, so each piece has a size that fits it (in inches). */
export const CALLIGRAPHY = [
  { id: "ayat-e-karima", title: "Ayat-e-Karima", widthIn: 33, heightIn: 15 },
  { id: "mashallah", title: "Mashallah", widthIn: 30, heightIn: 15 },
  { id: "lauh-e-qurani", title: "Lauh-e-Qurani", widthIn: 33, heightIn: 15 },
];

// Images live in public/art/<id>.jpg.
export const artUrl = (id: string) => `/art/${id}.jpg`;

const ART_FALLBACK = "linear-gradient(#e9a46a, #c46a4a 55%, #7a3b33 56%, #4e2a2a)";

export const DEFAULT_ARTWORK = artUrl(ARTWORKS[0].id);

/**
 * CSS background for a picture in a frame. Under each painting is one of our own
 * dummy drawings (public/art/dummy/1.svg to 8.svg), so a frame is never empty while
 * the painting files are missing. Once a painting is added, it covers the drawing.
 */
export function artBackground(art: string): string {
  // Calligraphy is always shown whole, on black, so no word is cut off in any size.
  if (CALLIGRAPHY.some((c) => artUrl(c.id) === art)) return `center / contain no-repeat url(${art}), #0b0a09`;
  const layers = [`center / cover no-repeat url(${art})`];
  const index = ARTWORKS.findIndex((a) => artUrl(a.id) === art);
  if (index >= 0) layers.push(`center / cover no-repeat url(/art/dummy/${index + 1}.svg)`);
  return [...layers, ART_FALLBACK].join(", ");
}
