"use client";

import type { CatalogSort, ProductListResponse } from "@framequote/types";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { toQueryString, type CatalogFilters } from "@/lib/catalog-filters";

type FilterBarProps = {
  filters: CatalogFilters;
  options: ProductListResponse["filterOptions"];
};

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const anyOption = (label: string) => ({ value: "", label });

const SORT_LABELS: Record<CatalogSort, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  newest: "Newest",
};

/**
 * The filter drop-downs. Changing one writes the new filters into the URL;
 * Next.js then re-runs the /frames server page, which asks the API for the
 * matching frames. startTransition keeps the old grid on screen (instead of
 * a blank page) until the new one is ready, and tells us it is loading.
 */
export function FilterBar({ filters, options }: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const hasFilters = Boolean(filters.style || filters.material || filters.colour || filters.size);

  function update(next: CatalogFilters) {
    startTransition(() => {
      router.replace(`${pathname}${toQueryString(next)}`, { scroll: false });
    });
  }

  // Every change goes back to page 1, because the old page number may not exist any more.
  function onFilterChange(key: "style" | "material" | "colour" | "size", value: string) {
    update({ ...filters, [key]: value || undefined, page: 1 });
  }

  return (
    <form
      aria-label="Filter and sort frames"
      aria-busy={isPending}
      className="grid grid-cols-2 gap-3 md:grid-cols-5"
      onSubmit={(event) => event.preventDefault()}
    >
      <Select
        label="Style"
        value={filters.style ?? ""}
        onChange={(event) => onFilterChange("style", event.target.value)}
        options={[anyOption("Any style"), ...options.styles.map((s) => ({ value: s, label: capitalise(s) }))]}
      />
      <Select
        label="Material"
        value={filters.material ?? ""}
        onChange={(event) => onFilterChange("material", event.target.value)}
        options={[anyOption("Any material"), ...options.materials.map((m) => ({ value: m, label: capitalise(m) }))]}
      />
      <Select
        label="Colour"
        value={filters.colour ?? ""}
        onChange={(event) => onFilterChange("colour", event.target.value)}
        options={[anyOption("Any colour"), ...options.colours.map((c) => ({ value: c, label: capitalise(c) }))]}
      />
      <Select
        label="Size"
        value={filters.size ?? ""}
        onChange={(event) => onFilterChange("size", event.target.value)}
        options={[anyOption("Any size"), ...options.sizes.map((s) => ({ value: s.id, label: s.label }))]}
      />
      <Select
        label="Sort by"
        className="col-span-2 md:col-span-1"
        value={filters.sort}
        onChange={(event) => update({ ...filters, sort: event.target.value as CatalogSort, page: 1 })}
        options={Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label }))}
      />
      {(isPending || hasFilters) && (
        <div className="col-span-2 flex items-center justify-end gap-3 md:col-span-5">
          {isPending && <span className="text-sm text-muted">Updating…</span>}
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => update({ sort: filters.sort, page: 1 })}>
              Clear filters
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
