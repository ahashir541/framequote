import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** The header and footer around every page. Inside a ShopProvider they show that shop's name. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
