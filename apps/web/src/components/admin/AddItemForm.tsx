"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { apiFetch } from "@/lib/client-api";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { PHOTO_SIDE, type Section } from "./MaterialsTab";

const options = (values: string[]) => values.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));

/** An "Add" button that opens a short form. Each kind of item only asks for what it needs. */
export function AddItemForm({ section, adminKey, onAdded }: { section: Section; adminKey: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const { kind, one } = section;

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name));
    const photo = form.get("photo");
    setBusy(true);
    setMessage(undefined);
    try {
      const item: Record<string, unknown> = { kind, name: text("name") };
      if (section.unit) item.pricePaisa = Number(text("rupees")) * 100;
      if (kind === "frame" || kind === "mat") item.hex = text("hex");
      if (kind === "frame" || kind === "glass") item.description = text("description");
      if (kind === "frame") {
        for (const name of ["material", "colour", "style", "finish"]) item[name] = text(name);
        item.faceWidthMm = Math.round(Number(text("widthIn")) * 25.4);
        item.depthMm = Math.round(Number(text("depthIn")) * 25.4);
      }
      if (photo instanceof File && photo.size > 0) item.photo = await shrinkPhoto(photo, PHOTO_SIDE);
      await apiFetch("/admin/items", { method: "POST", headers: { "x-admin-key": adminKey }, json: item });
      setMessage({ ok: true, text: `${text("name")} added. Customers can choose it now.` });
      setOpen(false);
      onAdded();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      {!open && <Button size="sm" variant="secondary" onClick={() => { setOpen(true); setMessage(undefined); }}>+ Add {one}</Button>}
      {open && (
        <form onSubmit={add} className="grid gap-3 rounded-lg bg-stage p-4 sm:grid-cols-2">
          <Input name="name" label="Name" required minLength={2} maxLength={40} />
          {section.unit && <Input name="rupees" label={`Price, Rs ${section.unit}`} type="number" min={1} max={100000} step={1} required />}
          {(kind === "frame" || kind === "mat") && (
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Colour in the preview
              <input name="hex" type="color" defaultValue={kind === "frame" ? "#5b3a29" : "#f4efe3"} className="h-11 w-full cursor-pointer rounded-lg border border-muted bg-surface p-1" />
            </label>
          )}
          {kind === "frame" && (
            <>
              <Select name="colour" label="Colour group" options={options(["gold", "black", "walnut", "natural", "silver", "white"])} />
              <Select name="material" label="Material" options={options(["wood", "polystyrene", "aluminium"])} />
              <Select name="style" label="Style" options={options(["classic", "modern", "ornate", "minimal"])} />
              <Input name="widthIn" label="Frame width, inches" type="number" min={0.2} max={5.9} step={0.1} required />
              <Input name="depthIn" label="Frame depth, inches" type="number" min={0.2} max={3.9} step={0.1} required />
              <Input name="finish" label="Finish, e.g. Matte black" required minLength={2} maxLength={60} />
            </>
          )}
          {(kind === "frame" || kind === "glass") && <Input name="description" label="Short description (optional)" maxLength={300} />}
          {section.photo && (
            <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
              {kind === "picture" ? "Photo" : "Photo (optional)"}
              <input name="photo" type="file" accept="image/*" required={kind === "picture"} className="w-full text-sm" />
            </label>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" size="sm" disabled={busy}>{busy ? "Adding…" : `Add ${one}`}</Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </form>
      )}
      {message && <p role="status" className={message.ok ? "mt-2 text-sm text-success" : "mt-2 text-sm text-danger"}>{message.text}</p>}
    </div>
  );
}
