"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { AdminHeaders } from "@/lib/admin-login";
import { apiFetch } from "@/lib/client-api";

type Charges = {
  minPricePaisa: number;
  labour: { maxUi: number; paisa: number }[];
  discounts: { minQty: number; discountPct: number }[];
};

/** Labour by frame size, the lowest price for one frame, and quantity discounts. Saved together. */
export function ChargesForm({ adminHeaders }: { adminHeaders: AdminHeaders }) {
  const [charges, setCharges] = useState<Charges>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  useEffect(() => {
    apiFetch<Charges>("/admin/charges", { headers: adminHeaders })
      .then(setCharges)
      .catch((e: Error) => setMessage({ ok: false, text: e.message }));
  }, [adminHeaders]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!charges) return;
    const form = new FormData(event.currentTarget);
    const number = (name: string) => Number(form.get(name));
    setBusy(true);
    try {
      await apiFetch("/admin/charges", {
        method: "PUT",
        headers: adminHeaders,
        json: {
          minPricePaisa: number("min") * 100,
          labour: charges.labour.map((b) => ({ ...b, paisa: number(`labour-${b.maxUi}`) * 100 })),
          discounts: charges.discounts.map((d) => ({ ...d, discountPct: number(`discount-${d.minQty}`) })),
        },
      });
      setMessage({ ok: true, text: "Saved" });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <h2 className="font-display text-xl">Labour and discounts</h2>
      {charges && (
        <form onSubmit={save} onChange={() => setMessage(undefined)} className="mt-2">
          {charges.labour.map((b, i) => {
            const isLast = i === charges.labour.length - 1;
            const label = isLast && i > 0 ? `Labour, bigger than ${charges.labour[i - 1].maxUi} in` : `Labour, up to ${b.maxUi} in`;
            return <Field key={b.maxUi} name={`labour-${b.maxUi}`} label={label} hint="Rs, by width + height" value={b.paisa / 100} min={1} max={100000} />;
          })}
          <Field name="min" label="Lowest price for one frame" hint="Rs, before discount" value={charges.minPricePaisa / 100} min={1} max={100000} />
          {charges.discounts.map((d) => (
            <Field key={d.minQty} name={`discount-${d.minQty}`} label={`Discount for ${d.minQty} or more`} hint="%" value={d.discountPct} min={0} max={50} />
          ))}
          <Button type="submit" size="sm" className="mt-3" disabled={busy}>{busy ? "Saving…" : "Save labour and discounts"}</Button>
        </form>
      )}
      {message && <p role="status" className={message.ok ? "mt-2 text-sm text-success" : "mt-2 text-sm text-danger"}>{message.text}</p>}
    </section>
  );
}

function Field({ name, label, hint, value, min, max }: { name: string; label: string; hint: string; value: number; min: number; max: number }) {
  return (
    <label className="flex items-center gap-3 border-b border-border py-3">
      <span className="min-w-24 flex-1">
        <span className="block font-medium">{label}</span>
        <span className="text-sm text-muted">{hint}</span>
      </span>
      <input name={name} type="number" min={min} max={max} step={1} required defaultValue={value} className="h-11 w-24 rounded-lg border border-muted bg-surface px-3" />
    </label>
  );
}
