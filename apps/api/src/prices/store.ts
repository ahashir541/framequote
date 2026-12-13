import { createClient } from "@supabase/supabase-js";
import type { CatalogSource } from "../catalog/source.js";
import { retailPaisa } from "../catalog/seed-data.js";

export const PRICE_KINDS = ["frame", "mat", "glass", "hanging"] as const;
export type PriceKind = (typeof PRICE_KINDS)[number];

/** Reads and saves the price of each material. A material is found by its SKU, e.g. "mat-ivory". */
export interface PriceStore {
  /** Every saved price in paisa, by SKU. */
  all(): Promise<Map<string, number>>;
  /** Saves one price. Returns false if that material does not exist. */
  set(kind: PriceKind, sku: string, paisa: number): Promise<boolean>;
}

/** Keeps changed prices in memory, for tests and for running without Supabase. */
export class MemoryPriceStore implements PriceStore {
  private prices = new Map<string, number>();

  async all() {
    return this.prices;
  }

  async set(_kind: PriceKind, sku: string, paisa: number) {
    this.prices.set(sku, paisa);
    return true;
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
}

/** The same catalog, but with the saved prices, so every page shows what checkout will charge for. */
export function withSavedPrices(source: CatalogSource, store: PriceStore): CatalogSource {
  return {
    async listProducts() {
      const [rows, prices] = await Promise.all([source.listProducts(), store.all()]);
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
