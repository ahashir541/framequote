"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { AdminHeaders } from "@/lib/admin-login";
import { apiFetch } from "@/lib/client-api";
import { makeWoodStrip, shrinkPhoto } from "@/lib/shrink-photo";
import { PHOTO_SIDE, type Item, type Section } from "./MaterialsTab";

const options = (values: string[]) => values.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));

/** Frames are measured in inches in the shop, and saved in millimetres. */
const toInches = (mm?: number) => mm && Number((mm / 25.4).toFixed(2));
const toMm = (inches: string) => Math.round(Number(inches) * 25.4);

type ItemFormProps = {
  section: Section;
  adminHeaders: AdminHeaders;
  /** The item to correct. Without it, the form adds a new one. */
  item?: Item;
  onSaved: (item: Item) => void;
  onCancel: () => void;
};

/** A short form to add an item, or to correct one. Each kind of item only asks for what it needs. */
export function ItemForm({ section, adminHeaders, item, onSaved, onCancel }: ItemFormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const { kind, one } = section;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name));
    const photo = form.get("photo");
    const strip = form.get("strip");
    setBusy(true);
    setError(undefined);
    try {
      const details: Record<string, unknown> = { name: text("name") };
      if (kind === "frame" || kind === "mat") details.hex = text("hex");
      if (kind === "frame" || kind === "glass") details.description = text("description");
      if (kind === "frame") {
        for (const name of ["material", "colour", "style", "finish"]) details[name] = text(name);
        details.faceWidthMm = toMm(text("widthIn"));
        details.depthMm = toMm(text("depthIn"));
      }
      if (!item) {
        details.kind = kind;
        if (section.unit) details.pricePaisa = Number(text("rupees")) * 100;
        if (photo instanceof File && photo.size > 0) details.photo = await shrinkPhoto(photo, PHOTO_SIDE);
        if (strip instanceof File && strip.size > 0) details.strip = await makeWoodStrip(strip);
      }
      const path = item ? `/admin/items/${item.sku}` : "/admin/items";
      onSaved(await apiFetch<Item>(path, { method: item ? "PATCH" : "POST", headers: adminHeaders, json: details }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-2 grid gap-3 rounded-lg bg-stage p-4 sm:grid-cols-2">
      <Input name="name" label="Name" defaultValue={item?.name} required minLength={2} maxLength={40} />
      {!item && section.unit && <Input name="rupees" label={`Price, Rs ${section.unit}`} type="number" min={1} max={100000} step={1} required />}
      {(kind === "frame" || kind === "mat") && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Colour in the preview
          <input
            name="hex"
            type="color"
            defaultValue={item?.hex ?? (kind === "frame" ? "#5b3a29" : "#f4efe3")}
            className="h-11 w-full cursor-pointer rounded-lg border border-muted bg-surface p-1"
          />
        </label>
      )}
      {kind === "frame" && (
        <>
          <Select name="colour" label="Colour group" defaultValue={item?.colour} options={options(["gold", "black", "walnut", "natural", "silver", "white"])} />
          <Select name="material" label="Material" defaultValue={item?.material} options={options(["wood", "polystyrene", "aluminium"])} />
          <Select name="style" label="Style" defaultValue={item?.style} options={options(["classic", "modern", "ornate", "minimal"])} />
          <Input name="widthIn" label="Frame width, inches" type="number" min={0.2} max={5.91} step={0.01} defaultValue={toInches(item?.faceWidthMm)} required />
          <Input name="depthIn" label="Frame depth, inches" type="number" min={0.2} max={3.94} step={0.01} defaultValue={toInches(item?.depthMm)} required />
          <Input name="finish" label="Finish, e.g. Matte black" defaultValue={item?.finish} required minLength={2} maxLength={60} />
        </>
      )}
      {(kind === "frame" || kind === "glass") && <Input name="description" label="Short description (optional)" defaultValue={item?.description} maxLength={300} />}
      {!item && section.photo && (
        <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
          {kind === "picture" ? "Photo" : "Photo (optional)"}
          <input name="photo" type="file" accept="image/*" required={kind === "picture"} className="w-full text-sm" />
        </label>
      )}
      {!item && kind === "frame" && (
        <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
          Wood strip for the preview (optional)
          <input name="strip" type="file" accept="image/*" className="w-full text-sm" />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Saving…" : item ? "Save details" : `Add ${one}`}</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
