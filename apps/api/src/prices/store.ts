import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { SEED_RULES, SEED_TIERS } from "../pricing-data.js";
import { MAIN_SHOP } from "../shops/store.js";
import { ITEM_KINDS, type Item, type ItemKind, type SavedItem } from "./items.js";
import type { Photo } from "./photo.js";

/** The charges that are not for one material: labour by frame size, the lowest price, and quantity discounts. */
export type Charges = {
  minPricePaisa: number;
  labour: { maxUi: number; paisa: number }[]; // maxUi = the largest width + height, in inches
  discounts: { minQty: number; discountPct: number }[];
};

export type ItemChanges = Partial<Omit<Item, "kind" | "sku" | "addedOn">>;

/** Reads and saves everything the admin manages: materials, pictures, photos and charges. */
export interface PriceStore {
  items(): Promise<SavedItem[]>;
  /** Returns false if the SKU is already used. */
  add(item: Item): Promise<boolean>;
  /** Returns false if there is no such item. */
  change(kind: ItemKind, sku: string, changes: ItemChanges): Promise<boolean>;
  /** Saves a photo and returns its address. */
  savePhoto(sku: string, photo: Photo): Promise<string>;
  charges(): Promise<Charges>;
  saveCharges(charges: Charges): Promise<void>;
  /** What a customer needs to pay by bank transfer. Empty: this shop takes no bank transfers. */
  bankDetails(): Promise<string>;
  saveBankDetails(text: string): Promise<void>;
}

/** Keeps everything in memory, for tests and for running without Supabase. */
export class MemoryPriceStore implements PriceStore {
  private saved = new Map<string, SavedItem>();
  private savedCharges: Charges = {
    minPricePaisa: SEED_RULES.minPricePaisa,
    labour: SEED_RULES.labourBands,
    discounts: SEED_TIERS.filter((t) => t.kind === "retail").map(({ minQty, discountPct }) => ({ minQty, discountPct })),
  };

  async items() {
    return [...this.saved.values()];
  }

  async add(item: Item) {
    if (this.saved.has(item.sku)) return false;
    this.saved.set(item.sku, item);
    return true;
  }

  async change(kind: ItemKind, sku: string, changes: ItemChanges) {
    this.saved.set(sku, { kind, sku, ...this.saved.get(sku), ...changes });
    return true;
  }

  async savePhoto(_sku: string, photo: Photo) {
    return `data:${photo.type};base64,${photo.bytes.toString("base64")}`;
  }

  async charges() {
    return this.savedCharges;
  }

  async saveCharges(charges: Charges) {
    this.savedCharges = charges;
  }

  private bank = "";

  async bankDetails() {
    return this.bank;
  }

  async saveBankDetails(text: string) {
    this.bank = text;
  }
}

const COMMON = { sku: "sku", name: "name", active: "is_active" };

/** Which database table holds each kind of item, and the column for each field. */
export const TABLES: Record<ItemKind, { table: string; columns: Partial<Record<keyof Item, string>> }> = {
  frame: {
    table: "frame_mouldings",
    columns: {
      ...COMMON,
      pricePaisa: "price_per_ft_paisa",
      photoUrl: "photo_url",
      stripUrl: "strip_url",
      drawingUrl: "drawing_url",
      code: "code",
      hex: "hex",
      description: "description",
      faceWidthMm: "face_width_mm",
      depthMm: "depth_mm",
      material: "material",
      colour: "colour",
      style: "style",
      finish: "finish",
      addedOn: "added_on",
    },
  },
  mat: { table: "matboards", columns: { ...COMMON, pricePaisa: "price_per_sqft_paisa", photoUrl: "photo_url", hex: "hex" } },
  glass: { table: "glazing", columns: { ...COMMON, pricePaisa: "price_per_sqft_paisa", description: "description" } },
  hanging: { table: "hardware", columns: { ...COMMON, pricePaisa: "fee_paisa" } },
  picture: { table: "artworks", columns: { ...COMMON, photoUrl: "photo_url" } },
};

/** Turns our field names into database column names. Fields with no value are left out. */
export function toRow(kind: ItemKind, item: Partial<Item>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [field, column] of Object.entries(TABLES[kind].columns)) {
    const value = item[field as keyof Item];
    if (value !== undefined) row[column] = value;
  }
  // The groove that holds the picture is half the depth, like in the first frames.
  if (item.depthMm !== undefined) row.rebate_depth_mm = Math.max(1, Math.round(item.depthMm / 2));
  return row;
}

/** A new border also needs the colour column, which the website does not show. */
export function toNewRow(item: Item): Record<string, unknown> {
  const row = toRow(item.kind, item);
  if (item.kind === "mat") row.colour = item.name.toLowerCase();
  return row;
}

/** Turns a database row back into our field names. Empty columns are left out. */
export function fromRow(kind: ItemKind, row: Record<string, unknown>): SavedItem {
  const item: Record<string, unknown> = { kind };
  for (const [field, column] of Object.entries(TABLES[kind].columns)) {
    if (row[column] !== null && row[column] !== undefined) item[field] = row[column];
  }
  return item as SavedItem;
}

const PHOTO_BUCKET = "shop-photos";
const ALREADY_EXISTS = "23505"; // Postgres code for a repeated key

/** Keeps one shop's items in the Supabase tables that quotes and orders are calculated from, and photos in Supabase Storage. */
export class SupabasePriceStore implements PriceStore {
  private db;

  constructor(
    url: string,
    serviceRoleKey: string,
    private shop = MAIN_SHOP,
  ) {
    this.db = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  }

  async items() {
    const lists = await Promise.all(
      ITEM_KINDS.map(async (kind) => {
        const { table, columns } = TABLES[kind];
        const { data, error } = await this.db.from(table).select(Object.values(columns).join(", ")).eq("shop_id", this.shop).order("sku");
        if (error) throw error;
        return (data as unknown as Record<string, unknown>[]).map((row) => fromRow(kind, row));
      }),
    );
    return lists.flat();
  }

  async add(item: Item) {
    const { error } = await this.db.from(TABLES[item.kind].table).insert({ ...toNewRow(item), shop_id: this.shop });
    if (error?.code === ALREADY_EXISTS) return false;
    if (error) throw error;
    return true;
  }

  async change(kind: ItemKind, sku: string, changes: ItemChanges) {
    const { data, error } = await this.db.from(TABLES[kind].table).update(toRow(kind, changes)).eq("shop_id", this.shop).eq("sku", sku).select("sku");
    if (error) throw error;
    return data.length === 1;
  }

  async savePhoto(sku: string, photo: Photo) {
    // A new name every time, so browsers never show the old photo.
    const path = `${this.shop}/${sku}-${randomUUID()}.${photo.type.split("/")[1]}`;
    const bucket = this.db.storage.from(PHOTO_BUCKET);
    const { error } = await bucket.upload(path, photo.bytes, { contentType: photo.type });
    if (error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl;
  }

  async bankDetails() {
    const { data, error } = await this.db.from("shops").select("bank_details").eq("slug", this.shop).single();
    if (error) throw error;
    return data.bank_details as string;
  }

  async saveBankDetails(text: string) {
    const { error } = await this.db.from("shops").update({ bank_details: text }).eq("slug", this.shop);
    if (error) throw error;
  }

  private async latestRules() {
    const { data, error } = await this.db.from("price_rules").select("*").eq("shop_id", this.shop).order("version", { ascending: false }).limit(1).single();
    if (error) throw error;
    return data as { version: number; waste_factor: string; min_price_paisa: number; labour_bands: { max_ui: number; paisa: number }[] };
  }

  async charges() {
    const [rules, tiers] = await Promise.all([
      this.latestRules(),
      this.db.from("price_tiers").select("min_qty, discount_pct").eq("shop_id", this.shop).eq("kind", "retail").order("min_qty"),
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
      const { error } = await this.db.from("price_tiers").update({ discount_pct: discountPct }).eq("shop_id", this.shop).eq("kind", "retail").eq("min_qty", minQty);
      if (error) throw error;
    }
    // Price rules are never changed. A new version is added, so old orders still point at the rules they were priced with.
    const old = await this.latestRules();
    const { error } = await this.db.from("price_rules").insert({
      shop_id: this.shop,
      version: old.version + 1,
      waste_factor: old.waste_factor,
      min_price_paisa: minPricePaisa,
      labour_bands: labour.map((b) => ({ max_ui: b.maxUi, paisa: b.paisa })),
    });
    if (error) throw error;
  }
}
