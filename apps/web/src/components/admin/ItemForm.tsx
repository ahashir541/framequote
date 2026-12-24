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
    const drawing = form.get("drawing");
    setBusy(true);
    setError(undefined);
    try {
      const details: Record<string, unknown> = { name: text("name") };
      if (kind === "frame" || kind === "mat") details.hex = text("hex");
      if (kind === "frame" || kind === "glass") details.description = text("description");
      if (kind === "frame") {
        for (const name of ["code", "material", "colour", "style", "finish"]) details[name] = text(name);
        details.faceWidthMm = Number(text("widthMm"));
        details.depthMm = Number(text("depthMm"));
      }
      if (!item) {
        details.kind = kind;
        if (section.unit) details.pricePaisa = Number(text("rupees")) * 100;
        if (photo instanceof File && photo.size > 0) details.photo = await shrinkPhoto(photo, PHOTO_SIDE);
        if (strip instanceof File && strip.size > 0) details.strip = await makeWoodStrip(strip);
        if (drawing instanceof File && drawing.size > 0) details.drawing = await shrinkPhoto(drawing, PHOTO_SIDE);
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
      {!item && kind === "frame" && (
        <PhotoField name="strip" label="Photo of the sample strip" hint="One straight strip, cropped so that only the wood is left. The outside edge of the frame goes on top." />
      )}
      <Input name="name" label="Name" defaultValue={item?.name} required minLength={2} maxLength={40} />
      {kind === "frame" && <Input name="code" label="Code (optional)" placeholder="FG006-360S" defaultValue={item?.code} maxLength={30} />}
      {!item && section.unit && <Input name="rupees" label={`Price, Rs ${section.unit}`} type="number" min={1} max={100000} step={1} required />}
      {(kind === "frame" || kind === "mat") && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {kind === "frame" ? "Main colour of the wood" : "Colour in the preview"}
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
          <Input name="widthMm" label="Width in mm" type="number" min={5} max={150} step={1} defaultValue={item?.faceWidthMm} required />
          <Input name="depthMm" label="Depth in mm" type="number" min={5} max={100} step={1} defaultValue={item?.depthMm} required />
          <Input name="finish" label="Finish, e.g. Matte black" defaultValue={item?.finish} required minLength={2} maxLength={60} />
        </>
      )}
      {(kind === "frame" || kind === "glass") && <Input name="description" label="Short description (optional)" defaultValue={item?.description} maxLength={300} />}
      {!item && kind === "frame" && <PhotoField name="drawing" label="Size drawing (optional)" hint="The side of the strip with its sizes, from the supplier's sheet." />}
      {!item && kind !== "frame" && section.photo && (
        <PhotoField name="photo" label={kind === "picture" ? "Photo" : "Photo (optional)"} required={kind === "picture"} />
      )}
      {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Saving…" : item ? "Save details" : `Add ${one}`}</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

/** Lets the admin pick one photo. */
function PhotoField({ name, label, hint, required }: { name: string; label: string; hint?: string; required?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
      {label}
      {hint && <span className="font-normal text-muted">{hint}</span>}
      <input name={name} type="file" accept="image/*" required={required} className="w-full text-sm" />
    </label>
  );
}
