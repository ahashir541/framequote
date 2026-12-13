"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { QuoteRequest } from "./client-api";

export type CartItem = QuoteRequest & { id: string; label: string; unitPricePaisa: number; swatch?: string };

const KEY = "framequote-cart";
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
  const clear = useCallback(() => write([]), []);
  return { items, add, remove, clear };
}
