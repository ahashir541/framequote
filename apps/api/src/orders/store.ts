import { randomBytes } from "node:crypto";
import type { Breakdown } from "@framequote/pricing";
import type { OrderStage } from "@framequote/types";

export type Gift = { token: string; from: string; to: string; message: string; photo?: string };

export type OrderItem = { label: string; request: Record<string, unknown>; breakdown: Breakdown };

export type HistoryEntry = { from: OrderStage | null; to: OrderStage; note?: string; at: string };

export type Order = {
  code: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  payment: "cod" | "bank_transfer";
  items: OrderItem[];
  totalPaisa: number;
  status: OrderStage;
  pausedAt?: OrderStage;
  history: HistoryEntry[];
  gift?: Gift;
  createdAt: string;
};

/*
  In-memory order store for the demo. It has the same shape as the Supabase
  orders / order_items / status_history tables, and resets when the API restarts.
*/
export class OrderStore {
  private orders = new Map<string, Order>();
  private nextCode = 1001;

  create(data: Omit<Order, "code" | "status" | "history" | "createdAt">): Order {
    const now = new Date().toISOString();
    const order: Order = {
      ...data,
      code: `FQ-${this.nextCode++}`,
      status: "confirmed",
      history: [{ from: null, to: "confirmed", at: now }],
      createdAt: now,
    };
    this.orders.set(order.code, order);
    return order;
  }

  get(code: string): Order | undefined {
    return this.orders.get(code.toUpperCase());
  }

  list(): Order[] {
    return [...this.orders.values()].reverse();
  }

  findGift(token: string): Order | undefined {
    return [...this.orders.values()].find((o) => o.gift?.token === token);
  }

  static giftToken(): string {
    return randomBytes(9).toString("base64url");
  }
}
