import { notFound } from "next/navigation";
import { FrameCard } from "@/components/catalog/FrameCard";
import { ShopLink } from "@/components/shop/ShopContext";
import { getProducts, getShop } from "@/lib/api";

// The first page of one shop: its name, its city and its frames.
export default async function ShopHome({ params }: { params: Promise<{ shop: string }> }) {
  const { shop: slug } = await params;
  const shop = await getShop(slug);
  if (!shop) notFound();
  if (!shop.active) return null; // the layout shows "closed"
  const { items } = await getProducts({ sort: "newest", page: 1, pageSize: 24 }, slug);

  return (
    <>
      <section className="bg-primary text-primary-fg">
        <div className="mx-auto max-w-page px-gutter py-14 text-center md:py-20">
          <p className="text-sm tracking-widest uppercase opacity-80">Custom frames in {shop.city}</p>
          <h1 className="mt-3 font-display text-5xl font-bold sm:text-6xl">{shop.name}</h1>
          {shop.tagline && <p className="mx-auto mt-4 max-w-xl text-lg opacity-90">{shop.tagline}</p>}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ShopLink href="/studio" className="inline-flex h-13 items-center rounded-full bg-surface px-7 font-medium text-primary hover:bg-stage">
              Design your frame
            </ShopLink>
            {shop.whatsapp && (
              <a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center px-4 font-medium underline underline-offset-4">
                Ask on WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="frames" className="mx-auto max-w-page px-gutter py-section">
        <h2 id="frames" className="font-display text-3xl font-semibold">
          Our frames
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {items.map((frame, index) => (
            <li key={frame.id}>
              <FrameCard frame={frame} artwork={index} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
