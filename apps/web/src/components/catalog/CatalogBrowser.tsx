"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import type { FrameProduct } from "@/lib/catalog-types";
import {
  COLOURS,
  MATERIALS,
  STYLES,
  filterAndSort,
  toQueryString,
  type CatalogFilters,
  type SortOption,
} from "@/lib/catalog-filters";
import { FrameCard } from "./FrameCard";

type CatalogBrowserProps = {
  frames: FrameProduct[];
  sizeOptions: Array<{ id: string; label: string }>;
  initialFilters: CatalogFilters;
};

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const anyOption = (label: string) => ({ value: "", label });

const SORT_LABELS: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  newest: "Newest",
};

/**
 * The filter bar and the frame grid. The server reads the filters from the URL
 * for the first load; after that, filtering happens right here in the browser
 * (no server trip), so the grid updates instantly. We still write the filters
 * into the URL with history.replaceState, so the link can be shared.
 */
export function CatalogBrowser({ frames, sizeOptions, initialFilters }: CatalogBrowserProps) {
  const [filters, setFilters] = useState<CatalogFilters>(initialFilters);
  const results = filterAndSort(frames, filters);
  const hasFilters = Boolean(filters.style || filters.material || filters.colour || filters.size);

  function update(next: CatalogFilters) {
    setFilters(next);
    window.history.replaceState(null, "", `${window.location.pathname}${toQueryString(next)}`);
  }

  // Each drop-down sends "" for "Any", which we store as "no filter".
  function onFilterChange(key: "style" | "material" | "colour" | "size", value: string) {
    update({ ...filters, [key]: value || undefined });
  }

  return (
    <>
      <form
        aria-label="Filter and sort frames"
        className="grid grid-cols-2 gap-3 md:grid-cols-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <Select
          label="Style"
          value={filters.style ?? ""}
          onChange={(event) => onFilterChange("style", event.target.value)}
          options={[anyOption("Any style"), ...STYLES.map((style) => ({ value: style, label: capitalise(style) }))]}
        />
        <Select
          label="Material"
          value={filters.material ?? ""}
          onChange={(event) => onFilterChange("material", event.target.value)}
          options={[anyOption("Any material"), ...MATERIALS.map((m) => ({ value: m, label: capitalise(m) }))]}
        />
        <Select
          label="Colour"
          value={filters.colour ?? ""}
          onChange={(event) => onFilterChange("colour", event.target.value)}
          options={[anyOption("Any colour"), ...COLOURS.map((c) => ({ value: c, label: capitalise(c) }))]}
        />
        <Select
          label="Size"
          value={filters.size ?? ""}
          onChange={(event) => onFilterChange("size", event.target.value)}
          options={[anyOption("Any size"), ...sizeOptions.map((s) => ({ value: s.id, label: s.label }))]}
        />
        <Select
          label="Sort by"
          className="col-span-2 md:col-span-1"
          value={filters.sort}
          onChange={(event) => update({ ...filters, sort: event.target.value as SortOption })}
          options={Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label }))}
        />
      </form>

      <div className="mt-4 flex min-h-11 items-center justify-between gap-3">
        {/* aria-live: screen readers announce the new count after each change */}
        <p aria-live="polite" className="text-sm text-muted">
          {results.length} {results.length === 1 ? "frame" : "frames"}
        </p>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => update({ sort: filters.sort })}>
            Clear filters
          </Button>
        )}
      </div>

      {results.length > 0 ? (
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {results.map((frame) => (
            <li key={frame.id}>
              <FrameCard frame={frame} artwork={frames.indexOf(frame)} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-card border border-dashed border-border p-10 text-center">
          <p className="font-medium">No frames match these filters.</p>
          <Button variant="secondary" className="mt-4" onClick={() => update({ sort: filters.sort })}>
            Clear filters
          </Button>
        </div>
      )}
    </>
  );
}
