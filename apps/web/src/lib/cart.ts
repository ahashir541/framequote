"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { FrameLook } from "@/components/studio/FramedArt";
import type { Breakdown, QuoteRequest } from "./client-api";

export type CartItem = {
  id: string;
  label: string;
  request: QuoteRequest; // what we send to the API: only ids, sizes and quantity
  breakdown: Breakdown; // the price the server gave, shown to the buyer
  look: FrameLook; // how to draw the small preview
};

// "v2" because items are saved in a new shape. Carts saved in the old shape are ignored.
const KEY = "framequote-cart-v2";
const listeners = new Set<() => void>();
let cached: CartItem[] | null = null;

function read(): CartItem[] {
  if (cached) return cached;
  try {
    cached = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cached = [];
  }
  return cached!;
}

function write(items: CartItem[]) {
  cached = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

const EMPTY: CartItem[] = [];

/** The cart lives in localStorage, so it survives a page refresh. */
export function useCart() {
  const items = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => EMPTY,
  );
  const add = useCallback((item: Omit<CartItem, "id">) => write([...read(), { ...item, id: crypto.randomUUID() }]), []);
  const remove = useCallback((id: string) => write(read().filter((i) => i.id !== id)), []);
  /** Puts new prices from the server in the cart, in the same order as the items. */
  const updatePrices = useCallback(
    (breakdowns: Breakdown[]) => write(read().map((item, index) => ({ ...item, breakdown: breakdowns[index] ?? item.breakdown }))),
    [],
  );
  const clear = useCallback(() => write([]), []);
  const totalPaisa = items.reduce((sum, item) => sum + item.breakdown.totalPaisa, 0);
  return { items, totalPaisa, add, remove, updatePrices, clear };
}
