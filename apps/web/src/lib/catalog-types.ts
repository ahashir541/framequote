// Types for the frame catalog. In task I3 the same shape will come from the API.

export type FrameStyle = "modern" | "classic" | "ornate" | "minimal";
export type FrameMaterial = "wood" | "polystyrene" | "aluminium";
export type FrameColour = "gold" | "black" | "walnut" | "natural" | "silver" | "white";

/** One standard size a frame is sold in. Prices are integer paisa (Rs 1 = 100 paisa). */
export type FrameSize = {
  id: string; // e.g. "12x16", used in the URL
  label: string; // e.g. "12 × 16 in"
  widthIn: number;
  heightIn: number;
  pricePaisa: number;
};

/** Buying more pieces gives a discount, e.g. 10 or more = 10% off each. */
export type QuantityBreak = {
  minQty: number;
  discountPercent: number;
};

export type FrameProduct = {
  id: string; // moulding id, passed to /studio?moulding=<id>
  slug: string; // used in the URL: /frames/<slug>
  name: string;
  description: string;
  style: FrameStyle;
  material: FrameMaterial;
  colour: FrameColour;
  finish: string;
  faceWidthMm: number; // how wide the front of the moulding is
  depthMm: number; // how deep the frame is from the wall
  /** Three shades used to draw the moulding: highlight, main colour, shadow. */
  swatch: { light: string; base: string; dark: string };
  sizes: FrameSize[];
  quantityBreaks: QuantityBreak[];
  bestSeller: boolean;
  addedOn: string; // ISO date, used for "Newest" sort
};
