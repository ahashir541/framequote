import { createClient } from "@supabase/supabase-js";

/** The first shop. Its address has no /s/... and its login is a setting of the server. */
export const MAIN_SHOP = "framequote";

export type Shop = {
  slug: string; // the shop's address: /s/<slug>
  name: string;
  tagline: string;
  city: string;
  whatsapp: string | null; // 923001234567
  ownerEmail: string | null;
  passwordHash: string | null;
  active: boolean;
  createdAt: string;
};
export type NewShop = Omit<Shop, "active" | "createdAt">;

/** Keeps the list of shops. Materials, prices and orders are in the other stores. */
export interface ShopStore {
  find(slug: string): Promise<Shop | null>;
  list(): Promise<Shop[]>;
  /** Returns false if the address is already used. */
  create(shop: NewShop): Promise<boolean>;
  remove(slug: string): Promise<void>;
  /** Returns false if there is no such shop. */
  setActive(slug: string, active: boolean): Promise<boolean>;
}

/** Keeps shops in memory, for tests and for running without Supabase. */
export class MemoryShopStore implements ShopStore {
  private shops = new Map<string, Shop>();

  async find(slug: string) {
    return this.shops.get(slug) ?? null;
  }

  async list() {
    return [...this.shops.values()].reverse();
  }

  async create(shop: NewShop) {
    if (shop.slug === MAIN_SHOP || this.shops.has(shop.slug)) return false;
    this.shops.set(shop.slug, { ...shop, active: true, createdAt: new Date().toISOString() });
    return true;
  }

  async remove(slug: string) {
    this.shops.delete(slug);
  }

  async setActive(slug: string, active: boolean) {
    const shop = this.shops.get(slug);
    if (shop) shop.active = active;
    return Boolean(shop);
  }
}

const COLUMNS = "slug, name, tagline, city, whatsapp, ownerEmail:owner_email, passwordHash:password_hash, active:is_active, createdAt:created_at";
const ALREADY_EXISTS = "23505"; // Postgres code for a repeated key

/** Keeps shops in the shops table. The main shop is left out: it is not managed like the others. */
export class SupabaseShopStore implements ShopStore {
  private db;

  constructor(url: string, serviceRoleKey: string) {
    this.db = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  }

  async find(slug: string) {
    const { data, error } = await this.db.from("shops").select(COLUMNS).eq("slug", slug).neq("slug", MAIN_SHOP).maybeSingle();
    if (error) throw error;
    return data as Shop | null;
  }

  async list() {
    const { data, error } = await this.db.from("shops").select(COLUMNS).neq("slug", MAIN_SHOP).order("created_at", { ascending: false });
    if (error) throw error;
    return data as Shop[];
  }

  async create(shop: NewShop) {
    // A database function, so the shop and its first charges are saved together.
    const { error } = await this.db.rpc("create_shop", { p_shop: shop });
    if (error?.code === ALREADY_EXISTS) return false;
    if (error) throw error;
    return true;
  }

  async remove(slug: string) {
    const { error } = await this.db.from("shops").delete().eq("slug", slug).neq("slug", MAIN_SHOP);
    if (error) throw error;
  }

  async setActive(slug: string, active: boolean) {
    const { data, error } = await this.db.from("shops").update({ is_active: active }).eq("slug", slug).neq("slug", MAIN_SHOP).select("slug");
    if (error) throw error;
    return data.length === 1;
  }
}
