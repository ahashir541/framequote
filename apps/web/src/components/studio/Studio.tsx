"use client";

import type { StudioMaterialsResponse } from "@framequote/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/lib/cart";
import { ARTWORKS, ART_FALLBACK, DEFAULT_ARTWORK, artUrl } from "@/lib/artworks";
import { apiFetch, type Breakdown, type QuoteRequest } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { FramedArt, type FrameLook } from "./FramedArt";
import { WallPreview } from "./WallPreview";

const IN = 25.4;
const MAX_IN = 60;

export function Studio() {
  const params = useSearchParams();
  const { add } = useCart();
  const [materials, setMaterials] = useState<StudioMaterialsResponse>();
  const [error, setError] = useState<string>();
  const [view, setView] = useState<"studio" | "wall">("studio");
  const [art, setArt] = useState<string>();
  const [added, setAdded] = useState(false);

  const size = /^(\d{1,2})x(\d{1,2})$/.exec(params.get("size") ?? "");
  const [widthIn, setWidthIn] = useState(size ? Number(size[1]) : 16);
  const [heightIn, setHeightIn] = useState(size ? Number(size[2]) : 20);
  const [moulding, setMoulding] = useState("");
  const [mat, setMat] = useState(params.get("mat") ?? "");
  const [borderIn, setBorderIn] = useState(2);
  const [glazing, setGlazing] = useState(params.get("glazing") ?? "");
  const [hardware, setHardware] = useState("");
  const [qty, setQty] = useState(1);

  const [quote, setQuote] = useState<Breakdown>();
  const [quoteError, setQuoteError] = useState<string>();

  useEffect(() => {
    apiFetch<StudioMaterialsResponse>("/studio/materials")
      .then((m) => {
        setMaterials(m);
        const colour = params.get("colour");
        const wanted = params.get("moulding");
        setMoulding(
          m.mouldings.find((x) => x.id === wanted)?.id ?? m.mouldings.find((x) => x.colour === colour)?.id ?? m.mouldings[0]?.id ?? "",
        );
        setGlazing((v) => v || m.glazing[0]?.id || "");
        setHardware(m.hardware[0]?.id ?? "");
      })
      .catch(() => setError("Could not load materials. Is the API running?"));
  }, [params]);

  const request: QuoteRequest | undefined = useMemo(
    () =>
      moulding
        ? {
            mouldingSku: moulding,
            matSku: mat || undefined,
            glazingSku: glazing || undefined,
            hardwareSku: hardware || undefined,
            widthMm: Math.round(widthIn * IN),
            heightMm: Math.round(heightIn * IN),
            matBorderMm: mat ? Math.round(borderIn * IN) : 0,
            matLayers: mat ? 1 : 0,
            qty,
          }
        : undefined,
    [moulding, mat, glazing, hardware, widthIn, heightIn, borderIn, qty],
  );

  // Ask the server for the price 300 ms after the last change. The server is the only one who prices.
  useEffect(() => {
    if (!request) return;
    if (!(widthIn > 0 && heightIn > 0 && widthIn <= MAX_IN && heightIn <= MAX_IN)) {
      setQuote(undefined);
      setQuoteError(`Width and height must be between 1 and ${MAX_IN} in.`);
      return;
    }
    // A reply for an older request must never replace the newer price.
    let stale = false;
    setQuote(undefined);
    const t = setTimeout(() => {
      apiFetch<{ breakdown: Breakdown }>("/pricing/quote", { method: "POST", json: request })
        .then((r) => {
          if (stale) return;
          setQuote(r.breakdown);
          setQuoteError(undefined);
        })
        .catch((e: Error) => {
          if (stale) return;
          setQuote(undefined);
          setQuoteError(e.message === "Invalid request" ? `Please check the size (up to ${MAX_IN} in).` : e.message);
        });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [request, widthIn, heightIn]);

  if (error) return <p className="mt-6 text-danger">{error}</p>;
  if (!materials) return <p className="mt-6 text-muted">Loading materials…</p>;

  const m = materials.mouldings.find((x) => x.id === moulding) ?? materials.mouldings[0];
  const matRow = materials.mats.find((x) => x.id === mat);
  const look: FrameLook = {
    swatch: m.swatch,
    faceWidthMm: m.faceWidthMm,
    matHex: matRow?.hex,
    matBorderMm: borderIn * IN,
    widthMm: Math.max(widthIn, 1) * IN,
    heightMm: Math.max(heightIn, 1) * IN,
    art: art ?? DEFAULT_ARTWORK,
  };

  const chip = (active: boolean) =>
    cn("rounded-full border px-4 py-2 text-sm text-left", active ? "border-primary bg-primary/10 font-medium" : "border-border bg-surface");

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <section aria-label="Preview" className="flex min-w-0 flex-col gap-3">
        <div role="tablist" className="flex flex-wrap gap-2">
          {(["studio", "wall"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} className={chip(view === v)} onClick={() => setView(v)}>
              {v === "studio" ? "Studio view" : "✨ See it on my wall"}
            </button>
          ))}
        </div>
        {view === "studio" ? (
          <div className="grid place-items-center rounded-card bg-stage p-4 sm:p-8" style={{ minHeight: 420 }}>
            <FramedArt look={look} style={{ width: widthIn >= heightIn ? "85%" : undefined, height: widthIn < heightIn ? 380 : undefined, maxWidth: "100%" }} />
          </div>
        ) : (
          <WallPreview look={look} />
        )}
        <div>
          <p className="text-sm font-medium">Pick a masterpiece</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
            {ARTWORKS.map((a) => (
              <button
                key={a.id}
                type="button"
                title={`${a.title} by ${a.artist}`}
                aria-label={`${a.title} by ${a.artist}`}
                onClick={() => setArt(artUrl(a.id))}
                className={`size-16 shrink-0 rounded-full bg-cover bg-center ring-offset-2 transition hover:scale-110 ${(art ?? DEFAULT_ARTWORK) === artUrl(a.id) ? "ring-2 ring-primary" : ""}`}
                style={{ background: `center / cover url(${artUrl(a.id, 200)}), ${ART_FALLBACK}` }}
              />
            ))}
          </div>
        </div>
        <label className="text-sm">
          <span className="font-medium">Or upload your own picture: </span>
          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && setArt(URL.createObjectURL(e.target.files[0]))} />
        </label>
      </section>

      <section aria-label="Options" className="flex min-w-0 flex-col gap-5">
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-2 font-medium">Artwork size (inches)</legend>
          <NumberField label="Width" value={widthIn} onChange={setWidthIn} />
          <NumberField label="Height" value={heightIn} onChange={setHeightIn} />
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Frame</legend>
          <div className="grid grid-cols-2 gap-2">
            {materials.mouldings.map((x) => (
              <button key={x.id} className={chip(x.id === moulding)} onClick={() => setMoulding(x.id)}>
                <span className="mr-2 inline-block h-4 w-4 rounded-sm align-middle" style={{ background: x.swatch.base }} />
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Mat (border)</legend>
          <div className="flex flex-wrap gap-2">
            <button className={chip(!mat)} onClick={() => setMat("")}>No mat</button>
            {materials.mats.map((x) => (
              <button key={x.id} className={chip(x.id === mat)} onClick={() => setMat(x.id)}>
                <span className="mr-2 inline-block h-4 w-4 rounded-sm border border-border align-middle" style={{ background: x.hex }} />
                {x.name}
              </button>
            ))}
          </div>
          {mat && (
            <label className="mt-3 flex items-center gap-3 text-sm">
              Border width: {borderIn} in
              <input type="range" min={1} max={4} step={0.5} value={borderIn} onChange={(e) => setBorderIn(Number(e.target.value))} />
            </label>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Glass</legend>
          <div className="grid grid-cols-2 gap-2">
            {materials.glazing.map((x) => (
              <button key={x.id} className={chip(x.id === glazing)} onClick={() => setGlazing(x.id)} title={x.description}>
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Hanging</legend>
          <div className="flex flex-wrap gap-2">
            {materials.hardware.map((x) => (
              <button key={x.id} className={chip(x.id === hardware)} onClick={() => setHardware(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="rounded-card border border-border bg-surface p-5">
          <div className="flex items-end justify-between gap-4">
            <NumberField label="Quantity" value={qty} onChange={(v) => setQty(Math.max(1, Math.round(v)))} />
            <div className="text-right" aria-live="polite">
              {quote ? (
                <>
                  <p className="text-sm text-muted">
                    {formatPKR(quote.unitPricePaisa)} each{quote.discountPct > 0 && ` (−${quote.discountPct}%)`}
                  </p>
                  <p className="font-display text-3xl text-primary">{formatPKR(quote.totalPaisa)}</p>
                </>
              ) : (
                <p className="text-sm text-danger">{quoteError ?? "Calculating…"}</p>
              )}
            </div>
          </div>
          {quote && (
            <dl className="mt-4 grid grid-cols-2 gap-x-4 text-sm text-muted">
              <dt>Moulding</dt><dd className="text-right">{formatPKR(quote.mouldingPaisa)}</dd>
              <dt>Mat</dt><dd className="text-right">{formatPKR(quote.matPaisa)}</dd>
              <dt>Glass</dt><dd className="text-right">{formatPKR(quote.glazingPaisa)}</dd>
              <dt>Labour</dt><dd className="text-right">{formatPKR(quote.labourPaisa)}</dd>
              <dt>Hanging</dt><dd className="text-right">{formatPKR(quote.hardwarePaisa)}</dd>
            </dl>
          )}
          <Button
            className="mt-4 w-full"
            size="lg"
            disabled={!quote || !request}
            onClick={() => {
              // An uploaded picture only exists in this tab, so the cart shows the default art instead.
              const cartArt = look.art?.startsWith("blob:") ? undefined : look.art;
              add({ label: `${m.name}, ${widthIn} × ${heightIn} in`, request: request!, breakdown: quote!, look: { ...look, art: cartArt } });
              setAdded(true);
            }}
          >
            Add to cart
          </Button>
          {added && (
            <p className="mt-2 text-center text-sm text-success">
              Added. <Link href="/cart" className="underline">Go to cart</Link>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <input
        type="number"
        inputMode="decimal"
        step="any"
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        className="h-11 w-28 rounded-full border border-muted bg-surface px-3 text-base"
      />
    </label>
  );
}
