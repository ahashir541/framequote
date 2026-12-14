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
          <p className="inline-block rounded-full bg-accent/20 px-4 py-1 text-sm font-bold tracking-widest text-primary uppercase">Custom frames, made in Pakistan</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] font-bold sm:text-6xl">
            Your memories deserve <span className="text-primary underline decoration-accent decoration-4 underline-offset-8">more</span> than a drawer.
          </h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Pick your size, mat, moulding and glass. See the price before you order, then track your frame from our
            workshop to your door.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/studio" className={buttonClasses("primary", "lg")}>
              Start designing now →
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

      {/* Bold energy band: proof in numbers, then what makes us different. */}
      <section className="bg-primary text-primary-fg">
        <div className="mx-auto grid max-w-page grid-cols-3 gap-4 px-gutter py-10 text-center">
          {[
            ["Exact", "price before you pay"],
            ["6 stages", "tracked to your door"],
            ["100%", "made by hand in Pakistan"],
          ].map(([big, small]) => (
            <div key={big}>
              <p className="font-display text-3xl font-bold sm:text-5xl">{big}</p>
              <p className="mt-1 text-sm uppercase tracking-wider opacity-80">{small}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="special" className="mx-auto max-w-page px-gutter py-section">
        <h2 id="special" className="text-center font-display text-4xl font-bold sm:text-5xl">
          Don&apos;t guess. <span className="text-primary">See it. Feel it. Gift it.</span>
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {[
            ["🖼️", "Live Wall Preview", "Upload a photo of your wall and see your frame at its real size, before you spend a rupee.", "/studio"],
            ["🎁", "Gift Mode + QR Surprise", "A secret QR on the back of the frame reveals your message and photo when they scan it.", "/studio"],
            ["✨", "Frame Match Quiz", "Three quick questions and we pick the perfect frame, mat and glass for your room.", "/quiz"],
            ["💬", "WhatsApp Tracking", "Every step from workshop to doorstep, with updates straight on WhatsApp.", "/track"],
          ].map(([icon, title, text, href]) => (
            <Link key={title} href={href} className="group rounded-card border border-border bg-surface p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary hover:shadow-lg">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-accent/20 text-3xl">{icon}</span>
              <h3 className="mt-4 font-display text-2xl font-bold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
              <span className="mt-4 inline-block font-semibold text-primary group-hover:underline">Try it →</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="open-shop" className="mx-auto max-w-page px-gutter pb-section">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-card bg-stage p-8 md:p-12">
          <div>
            <h2 id="open-shop" className="font-display text-3xl font-semibold">Do you sell frames?</h2>
            <p className="mt-2 max-w-lg text-muted">Open your own shop here, with your frames, your prices and your own orders.</p>
          </div>
          <Link href="/start" className={buttonClasses("primary", "lg")}>Open your shop</Link>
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
