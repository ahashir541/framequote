import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { OrderStage } from "@framequote/types";
import type { NewOrder, Order, OrderStore } from "./store.js";

/**
 * Keeps orders in memory, for tests and for running without Supabase.
 * With a file path (ORDERS_FILE) they also survive a restart.
 */
export class MemoryOrderStore implements OrderStore {
  private orders = new Map<string, Order>();
  private nextCode = 1001;

  constructor(private file?: string) {
    if (file && existsSync(file)) {
      const saved = JSON.parse(readFileSync(file, "utf8")) as Order[];
      for (const o of saved) this.orders.set(o.code, o);
      this.nextCode = 1001 + saved.length;
    }
  }

  private save(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify([...this.orders.values()]));
  }

  async create(data: NewOrder): Promise<Order> {
    const now = new Date().toISOString();
    const order: Order = {
      ...data,
      code: `FQ-${this.nextCode++}`,
      status: "confirmed",
      history: [{ from: null, to: "confirmed", at: now }],
      createdAt: now,
    };
    this.orders.set(order.code, order);
    this.save();
    return order;
  }

  async get(code: string): Promise<Order | null> {
    return this.orders.get(code.toUpperCase()) ?? null;
  }

  async list(): Promise<Order[]> {
    return [...this.orders.values()].reverse();
  }

  async findGift(token: string): Promise<Order | null> {
    return [...this.orders.values()].find((o) => o.gift?.token === token) ?? null;
  }

  async changeStatus(code: string, from: OrderStage, to: OrderStage, note?: string): Promise<Order | null> {
    const order = await this.get(code);
    if (!order || order.status !== from) return null;
    order.pausedAt = to === "on_hold" ? from : null;
    order.status = to;
    order.history.push({ from, to, note, at: new Date().toISOString() });
    this.save();
    return order;
  }
}
