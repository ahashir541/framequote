import { createClient } from "@supabase/supabase-js";
import type { CatalogSource } from "../catalog/source.js";
import { retailPaisa } from "../catalog/seed-data.js";
import { SEED_RULES, SEED_TIERS } from "../pricing-data.js";

export const PRICE_KINDS = ["frame", "mat", "glass", "hanging"] as const;
export type PriceKind = (typeof PRICE_KINDS)[number];

/** The charges that are not for one material: labour by frame size, the lowest price, and quantity discounts. */
export type Charges = {
  minPricePaisa: number;
  labour: { maxUi: number; paisa: number }[]; // maxUi = the largest width + height, in inches
  discounts: { minQty: number; discountPct: number }[];
};

/** Reads and saves the price of each material. A material is found by its SKU, e.g. "mat-ivory". */
export interface PriceStore {
  /** Every saved price in paisa, by SKU. */
  all(): Promise<Map<string, number>>;
  /** Saves one price. Returns false if that material does not exist. */
  set(kind: PriceKind, sku: string, paisa: number): Promise<boolean>;
  charges(): Promise<Charges>;
  saveCharges(charges: Charges): Promise<void>;
}

/** Keeps changed prices in memory, for tests and for running without Supabase. */
export class MemoryPriceStore implements PriceStore {
  private prices = new Map<string, number>();
  private saved: Charges = {
    minPricePaisa: SEED_RULES.minPricePaisa,
    labour: SEED_RULES.labourBands,
    discounts: SEED_TIERS.filter((t) => t.kind === "retail").map(({ minQty, discountPct }) => ({ minQty, discountPct })),
  };

  async all() {
    return this.prices;
  }

  async set(_kind: PriceKind, sku: string, paisa: number) {
    this.prices.set(sku, paisa);
    return true;
  }

  async charges() {
    return this.saved;
  }

  async saveCharges(charges: Charges) {
    this.saved = charges;
  }
}

// Which database table and column holds each kind of price.
const TABLES: Record<PriceKind, { table: string; column: string }> = {
  frame: { table: "frame_mouldings", column: "price_per_ft_paisa" },
  mat: { table: "matboards", column: "price_per_sqft_paisa" },
  glass: { table: "glazing", column: "price_per_sqft_paisa" },
  hanging: { table: "hardware", column: "fee_paisa" },
};

/** Keeps prices in the Supabase tables that quotes and orders are calculated from. */
export class SupabasePriceStore implements PriceStore {
  private db;

  constructor(url: string, serviceRoleKey: string) {
    this.db = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  }

  async all() {
    const prices = new Map<string, number>();
    const results = await Promise.all(
      Object.values(TABLES).map(async ({ table, column }) => ({ column, ...(await this.db.from(table).select(`sku, ${column}`)) })),
    );
    for (const { column, data, error } of results) {
      if (error) throw error;
      for (const row of data as unknown as Record<string, string | number>[]) prices.set(String(row.sku), Number(row[column]));
    }
    return prices;
  }

  async set(kind: PriceKind, sku: string, paisa: number) {
    const { table, column } = TABLES[kind];
    const { data, error } = await this.db.from(table).update({ [column]: paisa }).eq("sku", sku).select("sku");
    if (error) throw error;
    return data.length === 1;
  }

  private async latestRules() {
    const { data, error } = await this.db.from("price_rules").select("*").order("version", { ascending: false }).limit(1).single();
    if (error) throw error;
    return data as { version: number; waste_factor: string; min_price_paisa: number; labour_bands: { max_ui: number; paisa: number }[] };
  }

  async charges() {
    const [rules, tiers] = await Promise.all([
      this.latestRules(),
      this.db.from("price_tiers").select("min_qty, discount_pct").eq("kind", "retail").order("min_qty"),
    ]);
    if (tiers.error) throw tiers.error;
    return {
      minPricePaisa: rules.min_price_paisa,
      labour: rules.labour_bands.map((b) => ({ maxUi: b.max_ui, paisa: b.paisa })),
      discounts: tiers.data.map((t) => ({ minQty: t.min_qty, discountPct: Number(t.discount_pct) })),
    };
  }

  async saveCharges({ minPricePaisa, labour, discounts }: Charges) {
    for (const { minQty, discountPct } of discounts) {
      const { error } = await this.db.from("price_tiers").update({ discount_pct: discountPct }).eq("kind", "retail").eq("min_qty", minQty);
      if (error) throw error;
    }
    // Price rules are never changed. A new version is added, so old orders still point at the rules they were priced with.
    const old = await this.latestRules();
    const { error } = await this.db.from("price_rules").insert({
      version: old.version + 1,
      waste_factor: old.waste_factor,
      min_price_paisa: minPricePaisa,
      labour_bands: labour.map((b) => ({ max_ui: b.maxUi, paisa: b.paisa })),
    });
    if (error) throw error;
  }
}

/** The same catalog, but with the saved prices, so every page shows what checkout will charge for. */
export function withSavedPrices(source: CatalogSource, store: PriceStore): CatalogSource {
  return {
    async listProducts() {
      const [products, prices, { discounts }] = await Promise.all([source.listProducts(), store.all(), store.charges()]);
      const quantityBreaks = [{ minQty: 1, discountPercent: 0 }, ...discounts.map((d) => ({ minQty: d.minQty, discountPercent: d.discountPct }))];
      const rows = products.map((row) => ({ ...row, quantityBreaks }));
      return rows.map((row) => {
        const pricePerFtPaisa = prices.get(row.id);
        if (pricePerFtPaisa === undefined || pricePerFtPaisa === row.pricePerFtPaisa) return row;
        // The ready-made sizes are priced from the same per-foot price.
        const sizes = row.sizes.map((size) => {
          const pricePaisa = retailPaisa(size, pricePerFtPaisa);
          return { ...size, pricePaisa, wholesalePricePaisa: pricePaisa * 0.8 };
        });
        return { ...row, pricePerFtPaisa, sizes };
      });
    },
    async listMats() {
      const [rows, prices] = await Promise.all([source.listMats(), store.all()]);
      return rows.map((row) => ({ ...row, pricePerSqftPaisa: prices.get(row.id) ?? row.pricePerSqftPaisa }));
    },
    async listGlazing() {
      const [rows, prices] = await Promise.all([source.listGlazing(), store.all()]);
      return rows.map((row) => ({ ...row, pricePerSqftPaisa: prices.get(row.id) ?? row.pricePerSqftPaisa }));
    },
    async listHardware() {
      const [rows, prices] = await Promise.all([source.listHardware(), store.all()]);
      return rows.map((row) => ({ ...row, feePaisa: prices.get(row.id) ?? row.feePaisa }));
    },
  };
}
