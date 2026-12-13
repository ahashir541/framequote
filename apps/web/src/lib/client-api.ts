"use client";

import { currentShop, shopApi } from "./shop";

// Calls our Express API straight from the browser (for live prices, checkout, tracking and admin).
export const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/** Thrown when the API answers with an error. `data` is the whole answer, for pages that need details. */
export class ApiFetchError extends Error {
  constructor(
    public status: number,
    public data: { error?: string },
  ) {
    super(data.error ?? `Request failed (${status})`);
  }
}

/** Calls the API for the shop that is open in the browser. */
export async function apiFetch<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(`${PUBLIC_API}/api/v1${shopApi(currentShop(), path)}`, {
    ...init,
    headers: { ...(init?.json !== undefined && { "content-type": "application/json" }), ...init?.headers },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiFetchError(res.status, data);
  return data as T;
}

export type QuoteRequest = {
  mouldingSku: string;
  matSku?: string;
  glazingSku?: string;
  hardwareSku?: string;
  widthMm: number;
  heightMm: number;
  matBorderMm: number;
  matLayers: number;
  qty: number;
};

export type Breakdown = {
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
};

export type OrderStage = "confirmed" | "printing" | "assembly" | "qc_packing" | "shipped" | "delivered" | "on_hold" | "cancelled";

export const STAGE_LABELS: Record<OrderStage, string> = {
  confirmed: "Order confirmed",
  printing: "Printing",
  assembly: "Frame assembly",
  qc_packing: "Quality check and packing",
  shipped: "Shipped",
  delivered: "Delivered",
  on_hold: "On hold",
  cancelled: "Cancelled",
};

export const FLOW: OrderStage[] = ["confirmed", "printing", "assembly", "qc_packing", "shipped", "delivered"];
