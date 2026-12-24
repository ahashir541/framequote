"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FramedArt } from "@/components/studio/FramedArt";
import { DEFAULT_ARTWORK } from "@/lib/artworks";
import { cn } from "@/lib/cn";
import type { AdminHeaders } from "@/lib/admin-login";
import { apiFetch } from "@/lib/client-api";
import { makeWoodStrip, shrinkPhoto } from "@/lib/shrink-photo";
import { BankDetailsForm } from "./BankDetailsForm";
import { ChargesForm } from "./ChargesForm";
import { ItemForm } from "./ItemForm";

export type ItemKind = "frame" | "mat" | "glass" | "hanging" | "picture";
export type Item = {
  kind: ItemKind;
  sku: string;
  name: string;
  active: boolean;
  pricePaisa?: number;
  photoUrl?: string;
  hex?: string;
  description?: string;
  // Only frames have these.
  code?: string;
  stripUrl?: string | null;
  drawingUrl?: string;
  faceWidthMm?: number;
  depthMm?: number;
  material?: string;
  colour?: string;
  style?: string;
  finish?: string;
};
export type Section = { kind: ItemKind; title: string; one: string; unit?: string; photo: boolean };

export const PHOTO_SIDE = 1000;

const SECTIONS: Section[] = [
  { kind: "frame", title: "Frame samples", one: "sample", unit: "per foot", photo: true },
  { kind: "mat", title: "Borders (mat)", one: "border", unit: "per sq ft", photo: true },
  { kind: "glass", title: "Glass", one: "glass", unit: "per sq ft", photo: false },
  { kind: "hanging", title: "Hanging", one: "hanging item", unit: "per frame", photo: false },
  { kind: "picture", title: "Pictures for the frame", one: "picture", photo: true },
];

/** Lets the admin add, hide and price everything a customer can choose. Prices are typed in rupees. */
export function MaterialsTab({ adminHeaders }: { adminHeaders: AdminHeaders }) {
  const [items, setItems] = useState<Item[]>();
  const [error, setError] = useState<string>();

  const load = useCallback(() => {
    apiFetch<Item[]>("/admin/items", { headers: adminHeaders })
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, [adminHeaders]);
  useEffect(load, [load]);

  if (error) return <p className="mt-6 text-danger" role="alert">{error}</p>;
  if (!items) return <p className="mt-6 text-muted">Loading materials…</p>;

  return (
    <>
      <p className="mt-6 text-muted">Customers see a change at once. Orders already placed keep their old price.</p>
      <div className="mt-4 grid items-start gap-6 lg:grid-cols-2">
        {SECTIONS.map((section) => {
          const rows = items.filter((item) => item.kind === section.kind);
          return (
            <section key={section.kind} className="rounded-card border border-border bg-surface p-5">
              <h2 className="font-display text-xl">{section.title}</h2>
              <AddItem section={section} adminHeaders={adminHeaders} onAdded={load} />
              {section.kind === "frame" && (
                <p className="mt-2 text-sm text-muted">
                  Customers choose from these samples in the catalogue. The <b>strip photo</b> is the picture they see, and the preview builds the
                  frame from it. Photograph one straight strip from above in good light, then crop it so that only the wood is left. Lay it flat with
                  the outside edge of the frame on top.
                </p>
              )}
              {section.kind === "picture" && <p className="mt-2 text-sm text-muted">The website&apos;s own paintings are always shown too.</p>}
              <ul className="mt-2 divide-y divide-border">
                {rows.map((item) => (
                  <ItemLine key={item.sku} item={item} section={section} adminHeaders={adminHeaders} />
                ))}
              </ul>
            </section>
          );
        })}
        <ChargesForm adminHeaders={adminHeaders} />
        <BankDetailsForm adminHeaders={adminHeaders} />
      </div>
    </>
  );
}

/** The "Add" button of a section. It opens the form. */
function AddItem({ section, adminHeaders, onAdded }: { section: Section; adminHeaders: AdminHeaders; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<string>();

  if (open) {
    const done = (item: Item) => {
      setOpen(false);
      setAdded(item.name);
      onAdded();
    };
    return <ItemForm section={section} adminHeaders={adminHeaders} onSaved={done} onCancel={() => setOpen(false)} />;
  }
  return (
    <div className="mt-2">
      <Button size="sm" variant="secondary" onClick={() => { setOpen(true); setAdded(undefined); }}>+ Add {section.one}</Button>
      {added && <p role="status" className="mt-2 text-sm text-success">{added} added. Customers can choose it now.</p>}
    </div>
  );
}

function ItemLine({ item: first, section, adminHeaders }: { item: Item; section: Section; adminHeaders: AdminHeaders }) {
  const [item, setItem] = useState(first);
  const [rupees, setRupees] = useState(String((first.pricePaisa ?? 0) / 100));
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  async function change(changes: () => Promise<object> | object, done: string) {
    setBusy(true);
    setMessage(undefined);
    try {
      setItem(await apiFetch<Item>(`/admin/items/${item.sku}`, { method: "PATCH", headers: adminHeaders, json: await changes() }));
      setMessage({ ok: true, text: done });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  function savePrice(event: FormEvent) {
    event.preventDefault();
    change(() => ({ pricePaisa: Number(rupees) * 100 }), "Price saved");
  }

  const picture = item.stripUrl ?? item.photoUrl;

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        {section.photo && (
          <span
            aria-hidden="true"
            className={cn("h-11 shrink-0 rounded-lg border border-border bg-cover", item.stripUrl ? "w-24 bg-left" : "w-11 bg-center")}
            style={picture ? { backgroundImage: `url("${picture}")` } : { backgroundColor: item.hex }}
          />
        )}
        <label htmlFor={item.sku} className={cn("min-w-24 flex-1", !item.active && "opacity-60")}>
          <span className="block font-medium">{item.name}{!item.active && " (hidden)"}</span>
          {item.code && <span className="block text-sm text-muted">{item.code}</span>}
          {section.unit && <span className="text-sm text-muted">Rs {section.unit}</span>}
        </label>
        {section.unit && (
          <form onSubmit={savePrice} className="flex items-center gap-2">
            <input
              id={item.sku}
              type="number"
              min={1}
              max={100000}
              step={1}
              required
              value={rupees}
              onChange={(e) => { setRupees(e.target.value); setMessage(undefined); }}
              className="h-11 w-24 rounded-lg border border-muted bg-surface px-3"
            />
            <Button type="submit" size="sm" disabled={busy || Number(rupees) * 100 === item.pricePaisa}>Save</Button>
          </form>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-4 text-sm">
        <button type="button" aria-expanded={editing} className="min-h-8 underline" onClick={() => { setEditing(!editing); setMessage(undefined); }}>
          Edit<span className="sr-only"> {item.name}</span>
        </button>
        <button type="button" disabled={busy} className="min-h-8 underline" onClick={() => change(() => ({ active: !item.active }), item.active ? "Hidden from customers" : "Customers can see it again")}>
          {item.active ? "Hide" : "Show"}<span className="sr-only"> {item.name}</span>
        </button>
        {section.photo && (
          <PhotoLink
            text={item.photoUrl ? "Change photo" : "Add photo"}
            name={item.name}
            disabled={busy}
            onPick={(file) => change(async () => ({ photo: await shrinkPhoto(file, PHOTO_SIDE) }), "Photo saved")}
          />
        )}
        {section.kind === "frame" && (
          <>
            <PhotoLink
              text={item.stripUrl ? "Change strip photo" : "Add strip photo"}
              name={item.name}
              disabled={busy}
              onPick={(file) => change(async () => ({ strip: await makeWoodStrip(file) }), "Strip photo saved")}
            />
            <PhotoLink
              text={item.drawingUrl ? "Change size drawing" : "Add size drawing"}
              name={item.name}
              disabled={busy}
              onPick={(file) => change(async () => ({ drawing: await shrinkPhoto(file, PHOTO_SIDE) }), "Size drawing saved")}
            />
          </>
        )}
        {message && <span role="status" className={message.ok ? "text-success" : "text-danger"}>{message.text}</span>}
      </div>
      {item.stripUrl && (
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          {/* The same drawing the customer sees, so a bad photo is noticed at once. */}
          <FramedArt
            className="w-28 shrink-0"
            look={{
              swatch: { light: item.hex!, base: item.hex!, dark: item.hex! },
              stripUrl: item.stripUrl,
              faceWidthMm: item.faceWidthMm!,
              matBorderMm: 0,
              widthMm: 254,
              heightMm: 203,
              art: DEFAULT_ARTWORK,
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- a small photo from our own storage */}
          {item.drawingUrl && <img src={item.drawingUrl} alt={`Size drawing of ${item.name}`} className="h-20 w-auto shrink-0 rounded-lg border border-border" />}
          <div>
            <p className="text-muted">Customers see this wood in the preview.</p>
            <button type="button" disabled={busy} className="min-h-8 underline" onClick={() => change(() => ({ strip: null }), "Strip photo removed")}>
              Remove strip photo<span className="sr-only"> of {item.name}</span>
            </button>
          </div>
        </div>
      )}
      {editing && (
        <ItemForm
          section={section}
          adminHeaders={adminHeaders}
          item={item}
          onSaved={(saved) => { setItem(saved); setEditing(false); setMessage({ ok: true, text: "Details saved" }); }}
          onCancel={() => setEditing(false)}
        />
      )}
    </li>
  );
}

/** A link that opens the file picker. */
function PhotoLink({ text, name, disabled, onPick }: { text: string; name: string; disabled: boolean; onPick: (file: File) => void }) {
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center underline focus-within:outline-2">
      {text}<span className="sr-only"> of {name}</span>
      <input
        type="file"
        accept="image/*"
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so the same file can be picked again
          if (file) onPick(file);
        }}
      />
    </label>
  );
}
