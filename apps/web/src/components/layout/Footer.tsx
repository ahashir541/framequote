"use client";

import { ShopLink, useShop } from "@/components/shop/ShopContext";
import Link from "next/link";
import { navLinks } from "./nav-links";

/** Site footer with the same links as the header and a short note about the shop. */
export function Footer() {
  const shop = useShop();

  return (
    <footer className="mt-section border-t border-border bg-surface">
      <div className="mx-auto grid max-w-page gap-8 px-gutter py-10 sm:grid-cols-2">
        <div>
          <p className="font-display text-xl font-semibold">{shop?.name ?? "FrameQuote"}</p>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Custom photo frames made in {shop?.city ?? "Pakistan"}. Design your frame, see the exact price, and track
            your order to your door.
          </p>
          {!shop && (
            <Link href="/start" className="mt-3 inline-block text-sm font-medium underline">
              Sell frames? Open your own shop
            </Link>
          )}
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-col gap-2 sm:items-end">
            {navLinks.map((link) => (
              <li key={link.href}>
                <ShopLink href={link.href} className="rounded-sm text-sm hover:underline">
                  {link.label}
                </ShopLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="border-t border-border px-gutter py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} FrameQuote · Web Technologies (CS-102) project, GU-Tech
      </p>
    </footer>
  );
}
