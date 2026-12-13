import type { FrameProduct, ProductListResponse } from "@framequote/types";
import { cache } from "react";
import { shopApi, type Shop } from "./shop";
import { toQueryString, type CatalogFilters } from "./catalog-filters";

/*
  Talks to our Express API. These functions run on the Next.js server
  (inside server components), so the browser never calls the API directly
  and the API address is not a secret.
*/

// API_URL is for a private address (Docker: http://api:4000). Without it we use the public address.
const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

/** Thrown when the API answers with an error, so the page can show a message. */
export class ApiError extends Error {
  constructor(
    public status: number,
    path: string,
  ) {
    super(`API request ${path} failed with status ${status}`);
  }
}

async function getJson<T>(path: string): Promise<T> {
  // no-store: always ask the API, so prices are never out of date.
  const res = await fetch(`${API_URL}/api/v1${path}`, { cache: "no-store" });
  if (!res.ok) throw new ApiError(res.status, path);
  return (await res.json()) as T;
}

/** The same, but null when the thing does not exist. */
async function getOrNull<T>(path: string): Promise<T | null> {
  try {
    return await getJson<T>(path);
  } catch (error) {
    // 404 = not found; 400 = the address has characters a real one never has. Both mean "no such thing".
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

/** One page of frames, filtered and sorted by the API. */
export function getProducts(filters: CatalogFilters, shop?: string): Promise<ProductListResponse> {
  return getJson<ProductListResponse>(shopApi(shop, `/catalog/products${toQueryString(filters)}`));
}

/**
 * One frame, or null if there is no such frame (the page then shows 404).
 * React's cache() means the page and its <title> share one API call per request.
 */
export const getProduct = cache(async (slug: string, shop?: string): Promise<FrameProduct | null> => {
  return getOrNull<FrameProduct>(shopApi(shop, `/catalog/products/${encodeURIComponent(slug)}`));
});

/** A shop's name and city, or null if there is no such shop. */
export const getShop = cache(async (slug: string): Promise<Shop | null> => getOrNull<Shop>(`/shops/${encodeURIComponent(slug)}`));
