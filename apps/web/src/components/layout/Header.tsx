"use client";

import { ShopLink, useShop } from "@/components/shop/ShopContext";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { shopPage } from "@/lib/shop";
import { navLinks } from "./nav-links";

/**
 * Site header. On wide screens the links sit in a row; on phones they hide
 * behind a "Menu" button that opens a panel. It is a client component
 * because the menu needs state (open or closed).
 */
export function Header() {
  const shop = useShop();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the menu when the user presses Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const isActive = (href: string) => {
    const page = shopPage(shop?.slug, href);
    return pathname === page || pathname.startsWith(`${page}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-page items-center justify-between px-gutter">
        <ShopLink href="/" className="flex min-w-0 items-center gap-2 rounded-sm">
          {/* Small gold frame mark: purely decorative, so hidden from screen readers */}
          <span aria-hidden="true" className="block size-6 shrink-0 rounded-[3px] border-[5px] border-gold" />
          <span className="truncate font-display text-2xl font-semibold">{shop?.name ?? "FrameQuote"}</span>
        </ShopLink>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <ShopLink
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2 font-medium whitespace-nowrap hover:bg-fg/5",
                    isActive(link.href) && "text-primary underline decoration-gold decoration-2 underline-offset-8",
                  )}
                >
                  {link.label}
                </ShopLink>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-lg px-3 font-medium hover:bg-fg/5 lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {/* Icon: three lines when closed, an X when open. The text says the same for screen readers. */}
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          {menuOpen ? "Close" : "Menu"}
        </button>
      </div>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-border bg-bg lg:hidden">
          <ul className="mx-auto flex max-w-page flex-col px-gutter py-2">
            {navLinks.map((link) => (
              <li key={link.href}>
                <ShopLink
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "block rounded-md px-3 py-3 text-lg font-medium hover:bg-fg/5",
                    isActive(link.href) && "text-primary",
                  )}
                >
                  {link.label}
                </ShopLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
