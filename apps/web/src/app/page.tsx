import Link from "next/link";
import { FrameCard } from "@/components/catalog/FrameCard";
import { FramePreview } from "@/components/catalog/FramePreview";
import { buttonClasses } from "@/components/ui/Button";
import { getProducts } from "@/lib/api";

// Home page: a hero with one framed piece, then the 8 best sellers, loaded from the API.
export default async function Home() {
  // "featured" puts best sellers first, so one request gives us everything we need.
  const { items } = await getProducts({ sort: "featured", page: 1, pageSize: 24 });
  const bestSellers = items.filter((frame) => frame.bestSeller).slice(0, 8);
  const heroFrame = items.find((frame) => frame.slug === "walnut-classic") ?? items[0];

  return (
    <>
      <section className="mx-auto grid max-w-page items-center gap-10 px-gutter py-12 md:grid-cols-2 md:py-section">
        <div>
          <p className="text-sm font-semibold tracking-widest text-muted uppercase">Custom frames, made in Pakistan</p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-semibold sm:text-5xl">
            Frame what matters, at an exact price.
          </h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Pick your size, mat, moulding and glass. See the price before you order, then track your frame from our
            workshop to your door.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/studio" className={buttonClasses("primary", "lg")}>
              Design your frame
            </Link>
            <Link href="/frames" className={buttonClasses("secondary", "lg")}>
              Browse frames
            </Link>
          </div>
        </div>

        {/* The framed piece: a wall with one frame hanging on it */}
        <div className="rounded-card bg-stage px-[18%] py-12">
          {heroFrame && <FramePreview frame={heroFrame} artwork={1} />}
        </div>
      </section>

      <section aria-labelledby="best-sellers" className="mx-auto max-w-page px-gutter pb-section">
        <div className="flex items-end justify-between gap-4">
          <h2 id="best-sellers" className="font-display text-3xl font-semibold">
            Best sellers
          </h2>
          <Link href="/frames" className="rounded-sm font-medium text-primary underline-offset-4 hover:underline">
            See all frames
          </Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {bestSellers.map((frame, index) => (
            <li key={frame.id}>
              <FrameCard frame={frame} artwork={index} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
