// Shared pricing engine. All money is integer paisa, all lengths are millimetres.

/** Converts a length in millimetres to inches. */
export function mmToInches(mm: number): number {
  return mm / 25.4;
}

/** Converts a length in inches to millimetres. */
export function inchesToMm(inches: number): number {
  return inches * 25.4;
}

const MM_PER_FT = 304.8;
const SQMM_PER_SQFT = 92903;

export interface FrameConfig {
  widthMm: number;
  heightMm: number;
  matBorderMm: number; // 0 = no mat
  matLayers: number; // 0, 1 or 2
  qty: number;
}

export interface Materials {
  moulding: { faceWidthMm: number; pricePerFtPaisa: number };
  mat?: { pricePerSqftPaisa: number };
  glazing?: { pricePerSqftPaisa: number };
  hardware?: { feePaisa: number };
}

export interface LabourBand {
  maxUi: number; // united inches (width + height)
  paisa: number;
}

export interface PriceRules {
  wasteFactor: number; // 0.10 = 10%
  minPricePaisa: number;
  labourBands: LabourBand[];
}

export interface Tier {
  kind: "retail" | "wholesale";
  tier: number | null;
  minQty: number;
  discountPct: number;
}

export interface Buyer {
  role: "customer" | "wholesale";
  wholesaleTier?: number;
  tiers: Tier[];
}

export interface Breakdown {
  mouldingPaisa: number;
  matPaisa: number;
  glazingPaisa: number;
  labourPaisa: number;
  hardwarePaisa: number;
  subtotalPaisa: number;
  discountPct: number;
  unitPricePaisa: number;
  qty: number;
  totalPaisa: number;
}

export class PricingError extends Error {}

/** Labour charge for a frame, picked by its united inches. */
export function labourFor(unitedInches: number, bands: LabourBand[]): number {
  const sorted = [...bands].sort((a, b) => a.maxUi - b.maxUi);
  const band = sorted.find((b) => unitedInches <= b.maxUi);
  if (!band) throw new PricingError("Frame is too large");
  return band.paisa;
}

/** Best discount the buyer qualifies for. Wholesale below its MOQ falls back to retail. */
export function discountFor(buyer: Buyer, qty: number): number {
  const fits = (t: Tier) => qty >= t.minQty;
  let best = 0;
  for (const t of buyer.tiers) {
    const isRetail = t.kind === "retail";
    const isMine = t.kind === "wholesale" && buyer.role === "wholesale" && t.tier === buyer.wholesaleTier;
    if ((isRetail || isMine) && fits(t)) best = Math.max(best, t.discountPct);
  }
  return best;
}

/** Calculates the full price breakdown for one frame line. */
export function price(config: FrameConfig, materials: Materials, rules: PriceRules, buyer: Buyer): Breakdown {
  const { widthMm, heightMm, matBorderMm, matLayers, qty } = config;
  if (!(widthMm > 0) || !(heightMm > 0)) throw new PricingError("Width and height must be positive");
  if (matBorderMm < 0) throw new PricingError("Mat border cannot be negative");
  if (!Number.isInteger(matLayers) || matLayers < 0 || matLayers > 2) throw new PricingError("Mat layers must be 0, 1 or 2");
  if (!Number.isInteger(qty) || qty < 1) throw new PricingError("Quantity must be a whole number of at least 1");
  if (matLayers > 0 && !materials.mat) throw new PricingError("Mat material is missing");

  const border = matLayers > 0 ? matBorderMm : 0;
  const gw = widthMm + 2 * border;
  const gh = heightMm + 2 * border;
  const areaSqft = (gw * gh) / SQMM_PER_SQFT;

  const mouldingLengthMm = 2 * (gw + gh + 4 * materials.moulding.faceWidthMm) * (1 + rules.wasteFactor);
  const mouldingPaisa = Math.round((mouldingLengthMm / MM_PER_FT) * materials.moulding.pricePerFtPaisa);
  const matPaisa = matLayers > 0 ? Math.round(matLayers * areaSqft * materials.mat!.pricePerSqftPaisa) : 0;
  const glazingPaisa = materials.glazing ? Math.round(areaSqft * materials.glazing.pricePerSqftPaisa) : 0;
  const labourPaisa = labourFor(mmToInches(gw + gh), rules.labourBands);
  const hardwarePaisa = materials.hardware?.feePaisa ?? 0;

  const subtotalPaisa = mouldingPaisa + matPaisa + glazingPaisa + labourPaisa + hardwarePaisa;
  const discountPct = discountFor(buyer, qty);
  const unitPricePaisa = Math.round(Math.max(rules.minPricePaisa, subtotalPaisa) * (1 - discountPct / 100));

  return {
    mouldingPaisa,
    matPaisa,
    glazingPaisa,
    labourPaisa,
    hardwarePaisa,
    subtotalPaisa,
    discountPct,
    unitPricePaisa,
    qty,
    totalPaisa: unitPricePaisa * qty,
  };
}
