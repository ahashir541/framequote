"use client";

import { ShopLink } from "@/components/shop/ShopContext";
import type { StudioMaterialsResponse } from "@framequote/types";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useCart, type OrderPicture } from "@/lib/cart";
import { ARTWORKS, CALLIGRAPHY, DEFAULT_ARTWORK, artBackground, artUrl } from "@/lib/artworks";
import { apiFetch, type Breakdown, type QuoteRequest } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { findSamples } from "@/lib/frame-catalogue";
import { checkPicture, fromUnit, isValidSize, MAX_IN, MIN_IN, sizeLabel, toUnit, type Unit } from "@/lib/print-size";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { uploadPicture } from "@/lib/upload-picture";
import { FrameAdvice } from "./FrameAdvice";
import { FrameCatalogue, SamplePicture } from "./FrameCatalogue";
import { FramedArt, type FrameLook } from "./FramedArt";
import { PictureUpload, type UploadedPicture } from "./PictureUpload";
import { WallPreview } from "./WallPreview";

const IN = 25.4;

export function Studio() {
  const params = useSearchParams();
  const { add } = useCart();
  const [materials, setMaterials] = useState<StudioMaterialsResponse>();
  const [error, setError] = useState<string>();
  const [view, setView] = useState<"studio" | "wall">("studio");
  const [art, setArt] = useState<string>();
  const [upload, setUpload] = useState<UploadedPicture>();
  const [unit, setUnit] = useState<Unit>("in");
  const [added, setAdded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string>();
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const preview = useRef<HTMLElement>(null);
  const catalogueButton = useRef<HTMLButtonElement>(null);

  const size = /^(\d{1,2})x(\d{1,2})$/.exec(params.get("size") ?? "");
  const [widthIn, setWidthIn] = useState(size ? Number(size[1]) : 16);
  const [heightIn, setHeightIn] = useState(size ? Number(size[2]) : 20);
  const [moulding, setMoulding] = useState("");
  const [mat, setMat] = useState(params.get("mat") ?? "");
  const [borderIn, setBorderIn] = useState(2);
  const [matLayers, setMatLayers] = useState<1 | 2>(1);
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
          m.mouldings.find((x) => x.id === wanted)?.id ?? m.mouldings.find((x) => x.colour === colour)?.id ?? findSamples(m.mouldings, { text: "" })[0]?.id ?? "",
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
            matLayers: mat ? matLayers : 0,
            qty,
          }
        : undefined,
    [moulding, mat, matLayers, glazing, hardware, widthIn, heightIn, borderIn, qty],
  );

  // Ask the server for the price 300 ms after the last change. The server is the only one who prices.
  useEffect(() => {
    if (!request) return;
    if (!isValidSize(widthIn) || !isValidSize(heightIn)) {
      setQuote(undefined);
      setQuoteError(`Width and height must be between ${toUnit(MIN_IN, unit)} and ${toUnit(MAX_IN, unit)} ${unit}.`);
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
          setQuoteError(e.message === "Invalid request" ? "Please check the size and quantity." : e.message);
        });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [request, widthIn, heightIn, unit]);

  if (error) return <p className="mt-6 text-danger">{error}</p>;
  if (!materials) return <p className="mt-6 text-muted">Loading materials…</p>;

  const m = materials.mouldings.find((x) => x.id === moulding) ?? materials.mouldings[0];
  const matRow = materials.mats.find((x) => x.id === mat);
  const look: FrameLook = {
    swatch: m.swatch,
    stripUrl: m.stripUrl,
    faceWidthMm: m.faceWidthMm,
    matHex: matRow?.hex,
    matBorderMm: borderIn * IN,
    matLayers,
    widthMm: Math.max(widthIn, 1) * IN,
    heightMm: Math.max(heightIn, 1) * IN,
    art: art ?? DEFAULT_ARTWORK,
  };
  const picture = upload && art === upload.url ? upload : undefined;
  const tooBlurry = picture !== undefined && checkPicture(picture, widthIn, heightIn).level === "blocked";

  /** The name of the picture in the frame, or undefined while only our example is shown. */
  function pictureTitle(): string | undefined {
    if (picture) return `Own picture (${picture.file.name.slice(0, 80)})`;
    const painting = ARTWORKS.find((a) => artUrl(a.id) === art);
    if (painting) return `${painting.title} by ${painting.artist}`;
    const calligraphy = CALLIGRAPHY.find((c) => artUrl(c.id) === art);
    if (calligraphy) return `${calligraphy.title} calligraphy`;
    return materials?.pictures.find((p) => p.photoUrl === art)?.name;
  }
  const title = pictureTitle();

  async function addToCart() {
    if (!request || !quote) return;
    setAdding(true);
    setAdded(false);
    setAddError(undefined);
    try {
      let chosen: OrderPicture | undefined = title ? { title } : undefined;
      let cartArt = look.art;
      if (picture) {
        // The picture only exists in this tab, so the shop gets the file now and the cart keeps a small copy.
        const uploadId = picture.uploadId ?? (await uploadPicture(picture.file));
        setUpload((now) => (now?.url === picture.url ? { ...now, uploadId } : now)); // adding it again does not send it again
        chosen = { title: title!, uploadId };
        cartArt = await shrinkPhoto(picture.file, 240);
      }
      add({ label: `${m.name}${m.code && m.code !== m.name ? ` (${m.code})` : ""}, ${sizeLabel(widthIn, heightIn, unit)}`, request, breakdown: quote, look: { ...look, art: cartArt }, picture: chosen });
      setAdded(true);
    } catch (e) {
      setAddError(e instanceof TypeError ? "Your picture could not be sent. Check your internet and try again." : (e as Error).message);
    } finally {
      setAdding(false);
    }
  }

  function openCatalogue() {
    setCatalogueOpen(true);
    preview.current?.scrollIntoView({ block: "start" }); // the preview and the samples are seen together
  }

  function closeCatalogue() {
    setCatalogueOpen(false);
    // Back to where the customer was, after the options are on the page again.
    requestAnimationFrame(() => {
      catalogueButton.current?.scrollIntoView({ block: "center" });
      catalogueButton.current?.focus({ preventScroll: true });
    });
  }

  const chip = (active: boolean) =>
    cn("rounded-full border px-4 py-2 text-sm text-left", active ? "border-primary bg-primary/10 font-medium" : "border-border bg-surface");

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <section ref={preview} aria-label="Preview" className="flex min-w-0 scroll-mt-20 flex-col gap-3">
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
          <div className="mt-2 flex flex-wrap gap-2 pb-2">
            {ARTWORKS.map((a) => (
              <button
                key={a.id}
                type="button"
                title={`${a.title} by ${a.artist}`}
                aria-label={`${a.title} by ${a.artist}`}
                onClick={() => setArt(artUrl(a.id))}
                className={`size-16 shrink-0 rounded-full bg-cover bg-center ring-offset-2 transition hover:scale-110 ${art === artUrl(a.id) ? "ring-2 ring-primary" : ""}`}
                style={{ background: artBackground(artUrl(a.id)) }}
              />
            ))}
            {CALLIGRAPHY.map((c) => (
              <button
                key={c.id}
                type="button"
                title={`${c.title} calligraphy`}
                aria-label={`${c.title} calligraphy`}
                onClick={() => {
                  setArt(artUrl(c.id));
                  setWidthIn(c.widthIn);
                  setHeightIn(c.heightIn);
                }}
                className={`size-16 shrink-0 rounded-full bg-cover bg-center ring-offset-2 transition hover:scale-110 ${art === artUrl(c.id) ? "ring-2 ring-primary" : ""}`}
                style={{ backgroundImage: `url(${artUrl(c.id)})` }}
              />
            ))}
            {materials.pictures.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.name}
                aria-label={p.name}
                onClick={() => setArt(p.photoUrl)}
                className={`size-16 shrink-0 rounded-full bg-cover bg-center ring-offset-2 transition hover:scale-110 ${art === p.photoUrl ? "ring-2 ring-primary" : ""}`}
                style={{ background: artBackground(p.photoUrl) }}
              />
            ))}
          </div>
        </div>
        <PictureUpload
          picture={picture}
          widthIn={widthIn}
          heightIn={heightIn}
          unit={unit}
          onPicture={(p) => {
            setUpload(p);
            setArt(p.url);
          }}
          onUseSize={(w, h) => {
            setWidthIn(w);
            setHeightIn(h);
          }}
        />
      </section>

      {catalogueOpen && (
        <FrameCatalogue
          samples={materials.mouldings}
          chosen={m}
          price={quote && formatPKR(quote.totalPaisa)}
          onChoose={setMoulding}
          onClose={closeCatalogue}
        />
      )}
      <section aria-label="Options" className={cn("min-w-0 flex-col gap-5", catalogueOpen ? "hidden" : "flex")}>
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-2 font-medium">Artwork size</legend>
          <div className="col-span-2 flex gap-2">
            {(["in", "cm"] as const).map((u) => (
              <button key={u} type="button" aria-pressed={unit === u} className={chip(unit === u)} onClick={() => setUnit(u)}>
                {u === "in" ? "Inches" : "Centimetres"}
              </button>
            ))}
          </div>
          <NumberField label={`Width (${unit})`} value={toUnit(widthIn, unit)} onChange={(v) => setWidthIn(fromUnit(v, unit))} />
          <NumberField label={`Height (${unit})`} value={toUnit(heightIn, unit)} onChange={(v) => setHeightIn(fromUnit(v, unit))} />
        </fieldset>

        <FrameAdvice
          art={art ?? DEFAULT_ARTWORK}
          mouldings={materials.mouldings}
          mats={materials.mats}
          onPick={(mouldingId, matId) => {
            setMoulding(mouldingId);
            setMat(matId);
          }}
        />

        <fieldset>
          <legend className="mb-2 font-medium">Frame</legend>
          <div className="overflow-hidden rounded-card border border-border bg-surface">
            <SamplePicture sample={m} className="h-20 w-full" />
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="text-sm">
                <p className="font-medium">{m.name}</p>
                {m.code && <p className="text-muted">{m.code}</p>}
                <Rate paisa={m.pricePerFtPaisa} per="/ ft" />
              </div>
              <button ref={catalogueButton} type="button" className={buttonClasses("primary", "sm")} onClick={openCatalogue}>
                Choose from catalogue ({materials.mouldings.length})
              </button>
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Mat (border)</legend>
          <div className="flex flex-wrap gap-2">
            <button className={chip(!mat)} onClick={() => setMat("")}>No mat</button>
            {materials.mats.map((x) => (
              <button key={x.id} className={chip(x.id === mat)} onClick={() => setMat(x.id)}>
                <Swatch colour={x.hex} photoUrl={x.photoUrl} />
                {x.name}
                <Rate paisa={x.pricePerSqftPaisa} per="/ sq ft" />
              </button>
            ))}
          </div>
          {mat && (
            <>
              <div className="mt-3 flex flex-wrap gap-2">
                {([1, 2] as const).map((n) => (
                  <button key={n} type="button" aria-pressed={matLayers === n} className={chip(matLayers === n)} onClick={() => setMatLayers(n)}>
                    {n === 1 ? "Single mat" : "Double mat"}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-3 text-sm">
                Border width: {toUnit(borderIn, unit)} {unit}
                <input type="range" min={1} max={4} step={0.5} value={borderIn} onChange={(e) => setBorderIn(Number(e.target.value))} />
              </label>
            </>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Glass</legend>
          <div className="grid grid-cols-2 gap-2">
            {materials.glazing.map((x) => (
              <button key={x.id} className={chip(x.id === glazing)} onClick={() => setGlazing(x.id)} title={x.description}>
                {x.name}
                <Rate paisa={x.pricePerSqftPaisa} per="/ sq ft" />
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
                <Rate paisa={x.feePaisa} per="each" />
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
          <p className="mt-4 text-sm">
            <span className="font-medium">Picture: </span>
            {title ?? "None chosen yet. The painting in the frame is only an example."}
          </p>
          <Button
            className="mt-4 w-full"
            size="lg"
            disabled={!quote || !request || tooBlurry || adding}
            onClick={addToCart}
          >
            {!adding ? "Add to cart" : picture ? "Sending your picture…" : "Adding…"}
          </Button>
          {tooBlurry && <p className="mt-2 text-center text-sm text-danger">Choose a smaller size or a bigger picture first.</p>}
          {addError && <p role="alert" className="mt-2 text-center text-sm text-danger">{addError}</p>}
          {added && (
            <p className="mt-2 text-center text-sm text-success">
              Added. <ShopLink href="/cart" className="underline">Go to cart</ShopLink>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

/** The small square on a border button: its photo if the admin added one, otherwise its colour. */
function Swatch({ colour, photoUrl }: { colour: string; photoUrl?: string }) {
  return (
    <span
      className={cn("mr-2 inline-block rounded-sm border border-border bg-cover bg-center align-middle", photoUrl ? "size-9" : "size-4")}
      style={{ backgroundColor: colour, backgroundImage: photoUrl && `url("${photoUrl}")` }}
    />
  );
}

/** What a material costs, in small text under its name. */
function Rate({ paisa, per }: { paisa: number; per: string }) {
  return <span className="block text-xs font-normal text-muted">{paisa === 0 ? "Free" : `${formatPKR(paisa)} ${per}`}</span>;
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
