"use client";

import type { StudioMoulding } from "@framequote/types";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/cn";
import { capitalise, formatPKR } from "@/lib/format";
import { findSamples, samplePicture, type CatalogueFilter } from "@/lib/frame-catalogue";

type Props = {
  samples: StudioMoulding[];
  chosen: StudioMoulding;
  price?: string; // the price of the whole frame, already written in rupees
  onChoose: (id: string) => void;
  onClose: () => void;
};

/**
 * The shop's samples, next to the preview. Choosing one changes the preview at once, and the catalogue stays open to compare.
 * Only the list scrolls, so many samples never make the page longer. On a phone it covers the lower half of the screen.
 */
export function FrameCatalogue({ samples, chosen, price, onChoose, onClose }: Props) {
  const [filter, setFilter] = useState<CatalogueFilter>({ text: "" });
  const panel = useRef<HTMLElement>(null);
  const found = findSamples(samples, filter);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);

  /** A drop-down with only the values that the shop's samples have. */
  const choices = (key: "colour" | "material", all: string) => [
    { value: "", label: all },
    ...[...new Set(samples.map((s) => s[key]))].sort().map((value) => ({ value, label: capitalise(value) })),
  ];

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-label="Frame catalogue"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[52dvh] flex-col rounded-t-card border border-border bg-surface shadow-2xl outline-none lg:static lg:z-auto lg:h-[680px] lg:rounded-card lg:shadow-none"
    >
      <div className="border-b border-border p-3 lg:p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl">Frame catalogue</h2>
          <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Search
            <input
              type="search"
              value={filter.text}
              onChange={(e) => setFilter({ ...filter, text: e.target.value })}
              placeholder="FG006"
              className="h-11 w-full min-w-0 rounded-lg border border-muted bg-surface px-3 text-base font-normal"
            />
          </label>
          <Select
            label="Colour"
            className="min-w-0"
            value={filter.colour ?? ""}
            options={choices("colour", "All")}
            onChange={(e) => setFilter({ ...filter, colour: (e.target.value || undefined) as CatalogueFilter["colour"] })}
          />
          <Select
            label="Material"
            className="min-w-0"
            value={filter.material ?? ""}
            options={choices("material", "All")}
            onChange={(e) => setFilter({ ...filter, material: (e.target.value || undefined) as CatalogueFilter["material"] })}
          />
        </div>
      </div>

      <ul className="grid min-h-0 flex-1 auto-rows-max grid-cols-2 gap-3 overflow-y-auto overscroll-contain p-3 lg:p-4">
        {found.map((sample) => (
          <li key={sample.id}>
            <button
              type="button"
              aria-pressed={sample.id === chosen.id}
              onClick={() => onChoose(sample.id)}
              className={cn(
                "h-full w-full overflow-hidden rounded-lg! border text-left text-sm",
                sample.id === chosen.id ? "border-primary bg-primary/10 ring-2 ring-primary" : "border-border bg-surface hover:border-primary",
              )}
            >
              <SamplePicture sample={sample} className="h-20 w-full" />
              <span className="block px-3 py-2">
                <span className="block font-medium">{sample.name}</span>
                {sample.code && <span className="block text-xs text-muted">{sample.code}</span>}
                <span className="block text-xs text-muted">{formatPKR(sample.pricePerFtPaisa)} / ft</span>
              </span>
            </button>
          </li>
        ))}
        {found.length === 0 && <li className="col-span-2 py-6 text-center text-muted">No sample matches. Try another word or colour.</li>}
      </ul>

      <div className="flex items-center gap-3 border-t border-border p-3 lg:flex-wrap lg:p-4">
        {chosen.drawingUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={chosen.drawingUrl} alt={`Size drawing of ${chosen.name}`} className="hidden w-32 rounded-lg border border-border bg-white lg:block" />
        )}
        <div className="min-w-0 flex-1 text-sm" aria-live="polite">
          <p className="font-medium">{chosen.name}</p>
          <p className="text-muted">
            {chosen.faceWidthMm} mm wide, {chosen.depthMm} mm deep
            <span className="hidden lg:inline">. {capitalise(chosen.material)}, {chosen.finish}</span>
          </p>
          {chosen.description && <p className="hidden text-muted lg:line-clamp-2">{chosen.description}</p>}
        </div>
        <div className="shrink-0 text-right lg:flex lg:w-full lg:items-center lg:justify-between">
          {price && <p className="mb-1 font-display text-lg text-primary lg:mb-0 lg:text-2xl">{price}</p>}
          <Button size="sm" onClick={onClose}>Use this frame</Button>
        </div>
      </div>
    </section>
  );
}

/** A photo of the sample. Until the shop adds one, the frame's colours are drawn like a strip of wood, and it says so. */
export function SamplePicture({ sample, className }: { sample: StudioMoulding; className?: string }) {
  const picture = samplePicture(sample);
  const { light, base, dark } = sample.swatch;
  return (
    <span
      className={cn("flex items-end justify-end bg-cover bg-left", className)}
      style={{ backgroundImage: picture ? `url("${picture}")` : `linear-gradient(${light}, ${base} 25%, ${base} 70%, ${dark})` }}
    >
      {!picture && <span className="m-1 rounded bg-surface/90 px-1.5 text-xs text-fg">No photo yet</span>}
    </span>
  );
}
