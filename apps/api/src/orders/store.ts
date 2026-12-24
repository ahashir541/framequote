import { randomBytes } from "node:crypto";
import type { Breakdown } from "@framequote/pricing";
import type { OrderStage } from "@framequote/types";

export type Gift = { token: string; from: string; to: string; message: string; photo?: string };

/** What goes in the frame. uploadId is only there for the customer's own picture. */
export type OrderPicture = { title: string; uploadId?: string };

/** One line of an order. It keeps its own copy of the price, so later price changes never touch it. */
export type OrderItem = {
  label: string;
  request: Record<string, unknown>;
  breakdown: Breakdown;
  priceRuleId: number; // the version of the price rules that was used
  picture?: OrderPicture; // missing when the customer did not choose one
};

export type HistoryEntry = { from: OrderStage | null; to: OrderStage; note?: string | null; at: string };

export type Order = {
  code: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  notes?: string; // what the customer wrote for the shop
  payment: "cod" | "bank_transfer";
  items: OrderItem[];
  totalPaisa: number;
  status: OrderStage;
  pausedAt?: OrderStage | null;
  history: HistoryEntry[];
  gift?: Gift | null;
  createdAt: string;
};

export type NewOrder = Omit<Order, "code" | "status" | "pausedAt" | "history" | "createdAt">;

/**
 * Where orders are kept. The routes only know this interface, so the same code works with
 * - SupabaseOrderStore: the real database
 * - MemoryOrderStore: for tests, and for running without a database
 */
export interface OrderStore {
  create(order: NewOrder): Promise<Order>;
  get(code: string): Promise<Order | null>;
  list(): Promise<Order[]>;
  findGift(token: string): Promise<Order | null>;
  /** Moves an order from one stage to another. Returns null if it is no longer at `from`. */
  changeStatus(code: string, from: OrderStage, to: OrderStage, note?: string): Promise<Order | null>;
}

export function newGiftToken(): string {
  return randomBytes(9).toString("base64url");
}
