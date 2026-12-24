"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { FrameLook } from "@/components/studio/FramedArt";
import { useShop } from "@/components/shop/ShopContext";
import type { Breakdown, QuoteRequest } from "./client-api";

/** What goes in the frame. uploadId is only there for the customer's own picture. */
export type OrderPicture = { title: string; uploadId?: string };

export type CartItem = {
  id: string;
  label: string;
  request: QuoteRequest; // what we send to the API: only ids, sizes and quantity
  breakdown: Breakdown; // the price the server gave, shown to the buyer
  look: FrameLook; // how to draw the small preview
  picture?: OrderPicture; // missing when no picture was chosen
};

// "v2" because items are saved in a new shape. Carts saved in the old shape are ignored.
// Each shop has its own cart, because its frames and prices are its own.
const keyFor = (shop?: string) => (shop ? `framequote-cart-v2-${shop}` : "framequote-cart-v2");
const listeners = new Set<() => void>();
const cached = new Map<string, CartItem[]>();

function read(key: string): CartItem[] {
  if (!cached.has(key)) {
    try {
      cached.set(key, JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {
      cached.set(key, []);
    }
  }
  return cached.get(key)!;
}

function write(key: string, items: CartItem[]) {
  cached.set(key, items);
  localStorage.setItem(key, JSON.stringify(items));
  listeners.forEach((l) => l());
}

const EMPTY: CartItem[] = [];

/** The cart lives in localStorage, so it survives a page refresh. */
export function useCart() {
  const key = keyFor(useShop()?.slug);
  const items = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => read(key),
    () => EMPTY,
  );
  const add = useCallback((item: Omit<CartItem, "id">) => write(key, [...read(key), { ...item, id: crypto.randomUUID() }]), [key]);
  const remove = useCallback((id: string) => write(key, read(key).filter((i) => i.id !== id)), [key]);
  /** Puts new prices from the server in the cart, in the same order as the items. */
  const updatePrices = useCallback(
    (breakdowns: Breakdown[]) => write(key, read(key).map((item, index) => ({ ...item, breakdown: breakdowns[index] ?? item.breakdown }))),
    [key],
  );
  const clear = useCallback(() => write(key, []), [key]);
  const totalPaisa = items.reduce((sum, item) => sum + item.breakdown.totalPaisa, 0);
  return { items, totalPaisa, add, remove, updatePrices, clear };
}
