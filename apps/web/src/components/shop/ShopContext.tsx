"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { shopPage, type Shop } from "@/lib/shop";

const ShopContext = createContext<Shop | undefined>(undefined);

/** Tells everything inside it which shop it belongs to. The main shop has no provider. */
export function ShopProvider({ shop, children }: { shop: Shop; children: ReactNode }) {
  return <ShopContext value={shop}>{children}</ShopContext>;
}

/** The shop this page belongs to, or undefined in the main shop. */
export const useShop = () => useContext(ShopContext);

/** A link that stays inside the shop: "/cart" becomes "/s/ali-frames/cart". */
export function ShopLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={shopPage(useShop()?.slug, href)} {...props} />;
}
