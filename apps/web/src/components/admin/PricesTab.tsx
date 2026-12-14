"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/client-api";
import { formatPKR } from "@/lib/format";
import { ChargesForm } from "./ChargesForm";

type PriceRow = { kind: "frame" | "mat" | "glass" | "hanging"; sku: string; name: string; unit: string; pricePaisa: number };

const SECTIONS = [
  { kind: "frame", title: "Frames" },
  { kind: "mat", title: "Borders (mat)" },
  { kind: "glass", title: "Glass" },
  { kind: "hanging", title: "Hanging" },
] as const;

/** Lets the admin change the price of every frame, border, glass and hook. Prices are typed in rupees. */
export function PricesTab({ adminKey }: { adminKey: string }) {
  const [rows, setRows] = useState<PriceRow[]>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    apiFetch<PriceRow[]>("/admin/prices", { headers: { "x-admin-key": adminKey } })
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, [adminKey]);

  if (error) return <p className="mt-6 text-danger" role="alert">{error}</p>;
  if (!rows) return <p className="mt-6 text-muted">Loading prices…</p>;

  return (
    <>
      <p className="mt-6 text-muted">A new price is used for new quotes and orders. Orders already placed keep their old price.</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {SECTIONS.map(({ kind, title }) => (
          <section key={kind} className="rounded-card border border-border bg-surface p-5">
            <h2 className="font-display text-xl">{title}</h2>
            <ul className="mt-2 divide-y divide-border">
              {rows.filter((row) => row.kind === kind).map((row) => (
                <PriceLine key={row.sku} row={row} adminKey={adminKey} />
              ))}
            </ul>
          </section>
        ))}
        <ChargesForm adminKey={adminKey} />
      </div>
    </>
  );
}

function PriceLine({ row, adminKey }: { row: PriceRow; adminKey: string }) {
  const [saved, setSaved] = useState(row.pricePaisa);
  const [rupees, setRupees] = useState(String(row.pricePaisa / 100));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const changed = Number(rupees) * 100 !== saved;

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const updated = await apiFetch<PriceRow>(`/admin/prices/${row.kind}/${row.sku}`, {
        method: "PATCH",
        headers: { "x-admin-key": adminKey },
        json: { pricePaisa: Number(rupees) * 100 },
      });
      setSaved(updated.pricePaisa);
      setMessage({ ok: true, text: `Saved: ${formatPKR(updated.pricePaisa)} ${row.unit}` });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="py-3">
      <form onSubmit={save} className="flex flex-wrap items-center gap-3">
        <label htmlFor={row.sku} className="min-w-24 flex-1">
          <span className="block font-medium">{row.name}</span>
          <span className="text-sm text-muted">Rs {row.unit}</span>
        </label>
        <input
          id={row.sku}
          type="number"
          min={1}
          max={100000}
          step={1}
          required
          value={rupees}
          onChange={(e) => { setRupees(e.target.value); setMessage(undefined); }}
          className="h-11 w-24 rounded-lg border border-muted bg-surface px-3"
        />
        <Button type="submit" size="sm" disabled={busy || !changed}>{busy ? "Saving…" : "Save"}</Button>
      </form>
      {message && <p role="status" className={message.ok ? "mt-1 text-sm text-success" : "mt-1 text-sm text-danger"}>{message.text}</p>}
    </li>
  );
}
