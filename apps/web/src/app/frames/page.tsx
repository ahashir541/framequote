import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/catalog/FilterBar";
import { FrameCard } from "@/components/catalog/FrameCard";
import { buttonClasses } from "@/components/ui/Button";
import { getProducts } from "@/lib/api";
import { parseFilters, toQueryString } from "@/lib/catalog-filters";

export const metadata: Metadata = {
  title: "Frames · FrameQuote",
  description: "Browse wooden, gold, black and modern photo frames in standard sizes, with prices in PKR.",
};

type FramesPageProps = {
  // In Next.js 15 the URL query arrives as a Promise.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// /frames: reads the filters from the URL, asks the API for that page of frames,
// and renders the grid on the server. The filter bar changes the URL to update it.
export default async function FramesPage({ searchParams }: FramesPageProps) {
  const filters = parseFilters(await searchParams);
  const { items, total, page, totalPages, filterOptions } = await getProducts(filters);

  return (
    <div className="mx-auto max-w-page px-gutter py-6 md:py-10">
      <h1 className="font-display text-3xl font-semibold md:text-4xl">Frames</h1>
      <p className="mt-1 mb-4 text-muted">Ready-made sizes, or customise any frame in the studio.</p>

      <FilterBar filters={filters} options={filterOptions} />

      {/* aria-live: screen readers announce the new count after each change */}
      <p aria-live="polite" className="mt-4 mb-2 text-sm text-muted">
        {total} {total === 1 ? "frame" : "frames"}
      </p>

      {items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {items.map((frame, index) => (
            <li key={frame.id}>
              <FrameCard frame={frame} artwork={index} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-card border border-dashed border-border p-10 text-center">
          <p className="font-medium">No frames match these filters.</p>
          <Link href="/frames" className={buttonClasses("secondary", "md", "mt-4")}>
            Clear filters
          </Link>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4">
          {page > 1 && (
            <Link href={`/frames${toQueryString({ ...filters, page: page - 1 })}`} className={buttonClasses("secondary")}>
              Previous
            </Link>
          )}
          <span className="text-sm text-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link href={`/frames${toQueryString({ ...filters, page: page + 1 })}`} className={buttonClasses("secondary")}>
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
