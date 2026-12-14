import { createClient } from "@supabase/supabase-js";
import type { OrderStage } from "@framequote/types";
import { MAIN_SHOP } from "../shops/store.js";
import type { NewOrder, Order, OrderStore } from "./store.js";

/** Calls one of our database functions by name. Tests pass a version that uses a local test database. */
export type CallFunction = (name: string, args: Record<string, unknown>) => Promise<unknown>;

/** Calls the functions on the real Supabase project, with the server-only key. */
export function supabaseCaller(url: string, serviceRoleKey: string): CallFunction {
  const db = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  return async (name, args) => {
    const { data, error } = await db.rpc(name, args);
    if (error) throw error;
    return data;
  };
}

/**
 * Keeps one shop's orders in the orders, order_items and status_history tables.
 * The SQL is in supabase/migrations: 20261214000007_shops.sql and 20261214000008_order_notes.sql.
 */
export class SupabaseOrderStore implements OrderStore {
  constructor(
    private call: CallFunction,
    private shop = MAIN_SHOP,
  ) {}

  async create(order: NewOrder): Promise<Order> {
    const { items, ...details } = order;
    const lines = items.map(({ priceRuleId, ...snapshot }) => ({
      priceRuleId,
      snapshot, // label, request and price breakdown, exactly as they were at checkout
      unitPricePaisa: snapshot.breakdown.unitPricePaisa,
      qty: snapshot.breakdown.qty,
    }));
    return (await this.call("place_order", { p_order: details, p_items: lines, p_shop: this.shop })) as Order;
  }

  async get(code: string): Promise<Order | null> {
    return (await this.call("find_order", { p_code: code.toUpperCase(), p_shop: this.shop })) as Order | null;
  }

  async list(): Promise<Order[]> {
    return (await this.call("list_orders", { p_shop: this.shop })) as Order[];
  }

  async findGift(token: string): Promise<Order | null> {
    return (await this.call("find_gift_order", { p_token: token, p_shop: this.shop })) as Order | null;
  }

  async changeStatus(code: string, from: OrderStage, to: OrderStage, note?: string): Promise<Order | null> {
    const args = { p_code: code.toUpperCase(), p_from: from, p_to: to, p_note: note ?? null, p_shop: this.shop };
    return (await this.call("change_order_status", args)) as Order | null;
  }
}
