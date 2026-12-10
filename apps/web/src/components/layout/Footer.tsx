import Link from "next/link";
import { navLinks } from "./nav-links";

/** Site footer with the same links as the header and a short note about the shop. */
export function Footer() {
  return (
    <footer className="mt-section border-t border-border bg-surface">
      <div className="mx-auto grid max-w-page gap-8 px-gutter py-10 sm:grid-cols-2">
        <div>
          <p className="font-display text-xl font-semibold">FrameQuote</p>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Custom photo frames made in Pakistan. Design your frame, see the exact price, and track your order
            to your door.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-col gap-2 sm:items-end">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="rounded-sm text-sm hover:underline">
                  {link.label}
                </Link>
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
