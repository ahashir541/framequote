// Catalog types shared by the API (which sends them) and the web app (which shows them).
// Money is integer paisa (Rs 1 = 100 paisa). Lengths are millimetres unless the name says inches.

export type FrameStyle = "modern" | "classic" | "ornate" | "minimal";
export type FrameMaterial = "wood" | "polystyrene" | "aluminium";
export type FrameColour = "gold" | "black" | "walnut" | "natural" | "silver" | "white";
export type CatalogSort = "featured" | "price-asc" | "price-desc" | "newest";

/** One standard size a ready-made frame is sold in. */
export type FrameSize = {
  id: string; // e.g. "12x16", used in URLs
  label: string; // e.g. "12 × 16 in"
  widthIn: number;
  heightIn: number;
  pricePaisa: number; // retail price for one frame
};

/** Buying more pieces gives a discount, e.g. 10 or more = 10% off each. */
export type QuantityBreak = {
  minQty: number;
  discountPercent: number;
};

/** A ready-made frame as the public API returns it. Wholesale prices are never included. */
export type FrameProduct = {
  id: string; // moulding id, passed to /studio?moulding=<id>
  slug: string; // /frames/<slug>
  name: string;
  description: string;
  style: FrameStyle;
  material: FrameMaterial;
  colour: FrameColour;
  finish: string;
  faceWidthMm: number;
  depthMm: number;
  /** Three shades used to draw the moulding: highlight, main colour, shadow. */
  swatch: { light: string; base: string; dark: string };
  sizes: FrameSize[];
  fromPricePaisa: number; // cheapest size, for "From Rs ..." on cards
  quantityBreaks: QuantityBreak[];
  bestSeller: boolean;
  addedOn: string; // ISO date
  code?: string; // the supplier's code, e.g. FG006-360S
  photoUrl?: string; // a real photo, if the admin added one
  stripUrl?: string; // a strip of the real wood: previews are built from it
  drawingUrl?: string; // a drawing of the side of the moulding, with its sizes
};

/** Response of GET /api/v1/catalog/products */
export type ProductListResponse = {
  items: FrameProduct[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  /** Every value the filters can take, so the web app can build its drop-downs. */
  filterOptions: {
    styles: FrameStyle[];
    materials: FrameMaterial[];
    colours: FrameColour[];
    sizes: Array<{ id: string; label: string }>;
  };
};

/** Materials for the Custom Frame Studio: GET /api/v1/studio/materials */
export type StudioMoulding = {
  id: string;
  name: string;
  code?: string;
  description: string;
  colour: FrameColour;
  material: FrameMaterial;
  finish: string;
  faceWidthMm: number;
  depthMm: number;
  pricePerFtPaisa: number;
  swatch: { light: string; base: string; dark: string };
  photoUrl?: string;
  stripUrl?: string;
  drawingUrl?: string;
};

export type StudioMat = { id: string; name: string; hex: string; pricePerSqftPaisa: number; photoUrl?: string };
export type StudioGlazing = { id: string; name: string; description: string; pricePerSqftPaisa: number };
export type StudioHardware = { id: string; name: string; feePaisa: number };
export type StudioPicture = { id: string; name: string; photoUrl: string };

export type StudioMaterialsResponse = {
  mouldings: StudioMoulding[];
  mats: StudioMat[];
  glazing: StudioGlazing[];
  hardware: StudioHardware[];
  pictures: StudioPicture[]; // added by the admin
};
