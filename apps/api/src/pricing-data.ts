import { createClient } from "@supabase/supabase-js";
import type { Buyer, Materials, PriceRules } from "@framequote/pricing";
import type { CatalogSource } from "./catalog/source.js";
import type { Charges } from "./prices/store.js";

export interface MaterialIds {
  mouldingSku: string;
  matSku?: string;
  glazingSku?: string;
  hardwareSku?: string;
}

export interface PricingData {
  materials: Materials;
  rules: PriceRules & { id: number };
  tiers: Buyer["tiers"];
}

/** Loads one quote's materials and the current rules. Returns null if a material is missing. */
export type LoadPricingData = (ids: MaterialIds) => Promise<PricingData | null>;

export const loadFromSupabase = (shop: string): LoadPricingData => async (ids) => {
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const one = (table: string, cols: string, sku?: string) =>
    sku ? db.from(table).select(cols).eq("shop_id", shop).eq("sku", sku).eq("is_active", true).maybeSingle() : Promise.resolve({ data: null, error: null });

  const [m, mat, gl, hw, rule, tiers] = await Promise.all([
    one("frame_mouldings", "face_width_mm, price_per_ft_paisa", ids.mouldingSku),
    one("matboards", "price_per_sqft_paisa", ids.matSku),
    one("glazing", "price_per_sqft_paisa", ids.glazingSku),
    one("hardware", "fee_paisa", ids.hardwareSku),
    db.from("price_rules").select("*").eq("shop_id", shop).order("version", { ascending: false }).limit(1).single(),
    db.from("price_tiers").select("kind, tier, min_qty, discount_pct").eq("shop_id", shop),
  ]);
  for (const r of [m, mat, gl, hw, rule, tiers]) if (r.error) throw r.error;

  const row = (r: { data: unknown }) => r.data as Record<string, number> | null;
  if (!row(m) || (ids.matSku && !row(mat)) || (ids.glazingSku && !row(gl)) || (ids.hardwareSku && !row(hw))) return null;

  const r = rule.data as { id: number; waste_factor: string; min_price_paisa: number; labour_bands: { max_ui: number; paisa: number }[] };
  return {
    materials: {
      moulding: { faceWidthMm: row(m)!.face_width_mm, pricePerFtPaisa: row(m)!.price_per_ft_paisa },
      mat: row(mat) ? { pricePerSqftPaisa: row(mat)!.price_per_sqft_paisa } : undefined,
      glazing: row(gl) ? { pricePerSqftPaisa: row(gl)!.price_per_sqft_paisa } : undefined,
      hardware: row(hw) ? { feePaisa: row(hw)!.fee_paisa } : undefined,
    },
    rules: {
      id: r.id,
      wasteFactor: Number(r.waste_factor),
      minPricePaisa: r.min_price_paisa,
      labourBands: r.labour_bands.map((b) => ({ maxUi: b.max_ui, paisa: b.paisa })),
    },
    tiers: (tiers.data ?? []).map((t) => ({ kind: t.kind, tier: t.tier, minQty: t.min_qty, discountPct: Number(t.discount_pct) })),
  };
};

// Same rules and tiers as supabase/seed.sql, used when Supabase is not configured.
export const SEED_RULES = {
  id: 1,
  wasteFactor: 0.1,
  minPricePaisa: 100000,
  labourBands: [
    { maxUi: 40, paisa: 30000 },
    { maxUi: 60, paisa: 50000 },
    { maxUi: 80, paisa: 80000 },
    { maxUi: 1000, paisa: 120000 },
  ],
};
export const SEED_TIERS: Buyer["tiers"] = [
  { kind: "retail", tier: null, minQty: 5, discountPct: 5 },
  { kind: "retail", tier: null, minQty: 10, discountPct: 8 },
  { kind: "wholesale", tier: 1, minQty: 10, discountPct: 15 },
  { kind: "wholesale", tier: 2, minQty: 25, discountPct: 22 },
  { kind: "wholesale", tier: 3, minQty: 50, discountPct: 30 },
];

/** Reads materials from the in-memory catalog (the same rows the studio shows). */
export function loadFromCatalog(source: CatalogSource, loadCharges?: () => Promise<Charges>): LoadPricingData {
  return async (ids) => {
    const [products, mats, glazing, hardware] = await Promise.all([
      source.listProducts(),
      source.listMats(),
      source.listGlazing(),
      source.listHardware(),
    ]);
    const find = <T extends { id: string; active: boolean }>(rows: T[], id?: string) =>
      id ? rows.find((r) => r.id === id && r.active) : undefined;

    const m = find(products, ids.mouldingSku);
    const mat = find(mats, ids.matSku);
    const gl = find(glazing, ids.glazingSku);
    const hw = find(hardware, ids.hardwareSku);
    if (!m || (ids.matSku && !mat) || (ids.glazingSku && !gl) || (ids.hardwareSku && !hw)) return null;

    const charges = await loadCharges?.();
    return {
      materials: {
        moulding: { faceWidthMm: m.faceWidthMm, pricePerFtPaisa: m.pricePerFtPaisa },
        mat: mat && { pricePerSqftPaisa: mat.pricePerSqftPaisa },
        glazing: gl && { pricePerSqftPaisa: gl.pricePerSqftPaisa },
        hardware: hw && { feePaisa: hw.feePaisa },
      },
      rules: charges ? { ...SEED_RULES, minPricePaisa: charges.minPricePaisa, labourBands: charges.labour } : SEED_RULES,
      tiers: charges
        ? [...SEED_TIERS.filter((t) => t.kind !== "retail"), ...charges.discounts.map((d) => ({ ...d, kind: "retail" as const, tier: null }))]
        : SEED_TIERS,
    };
  };
}
