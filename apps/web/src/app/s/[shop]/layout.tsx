import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { ShopProvider } from "@/components/shop/ShopContext";
import { getShop } from "@/lib/api";

type ShopLayoutProps = { children: React.ReactNode; params: Promise<{ shop: string }> };

export async function generateMetadata({ params }: ShopLayoutProps): Promise<Metadata> {
  const shop = await getShop((await params).shop);
  if (!shop) return { title: "Shop not found" };
  return { title: { default: shop.name, template: `%s | ${shop.name}` }, description: shop.tagline || `Custom photo frames in ${shop.city}.` };
}

// Every page under /s/<shop> is inside this layout, so it looks the shop up once for all of them.
export default async function ShopLayout({ children, params }: ShopLayoutProps) {
  const shop = await getShop((await params).shop);
  if (!shop) notFound();

  return (
    <ShopProvider shop={shop}>
      <SiteFrame>
        {shop.active ? (
          children
        ) : (
          <div className="mx-auto max-w-xl px-gutter py-section text-center">
            <h1 className="font-display text-3xl font-semibold">{shop.name} is closed</h1>
            <p className="mt-3 text-muted">This shop is not taking orders right now.</p>
          </div>
        )}
      </SiteFrame>
    </ShopProvider>
  );
}
