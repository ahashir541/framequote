import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/catalog/CatalogBrowser";
import { parseFilters } from "@/lib/catalog-filters";
import { mockCatalog, SIZE_OPTIONS } from "@/lib/mock-catalog";

export const metadata: Metadata = {
  title: "Frames · FrameQuote",
  description: "Browse wooden, gold, black and modern photo frames in standard sizes, with prices in PKR.",
};

type FramesPageProps = {
  // In Next.js 15 the URL query arrives as a Promise.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// /frames: the full catalog. The server reads the filters from the URL so a
// shared link like /frames?colour=gold opens already filtered.
export default async function FramesPage({ searchParams }: FramesPageProps) {
  const initialFilters = parseFilters(await searchParams, SIZE_OPTIONS.map((size) => size.id));

  return (
    <div className="mx-auto max-w-page px-gutter py-6 md:py-10">
      <h1 className="font-display text-3xl font-semibold md:text-4xl">Frames</h1>
      <p className="mt-1 mb-4 text-muted">Ready-made sizes, or customise any frame in the studio.</p>
      <CatalogBrowser frames={mockCatalog} sizeOptions={SIZE_OPTIONS} initialFilters={initialFilters} />
    </div>
  );
}
