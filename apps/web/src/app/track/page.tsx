"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch, FLOW, STAGE_LABELS, type OrderStage } from "@/lib/client-api";
import { formatPKR } from "@/lib/format";

type Tracked = {
  code: string;
  status: OrderStage;
  totalPaisa: number;
  history: { to: OrderStage; at: string; note?: string }[];
  items: { label: string; qty: number }[];
};

function Track() {
  const params = useSearchParams();
  const [order, setOrder] = useState<Tracked>();
  const [error, setError] = useState<string>();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError(undefined);
    try {
      setOrder(await apiFetch<Tracked>(`/orders/track?code=${encodeURIComponent(String(f.get("code")))}&phone=${encodeURIComponent(String(f.get("phone")))}`));
    } catch {
      setOrder(undefined);
      setError("No order matches that number and phone.");
    }
  }

  const reached = (s: OrderStage) => order?.history.find((h) => h.to === s);

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="font-heading text-3xl">Track your order</h1>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <Input name="code" label="Order number" placeholder="FQ-1001" defaultValue={params.get("code") ?? ""} required />
        <Input name="phone" label="Phone used for the order" placeholder="03XX-XXXXXXX" required />
        <Button type="submit">Track</Button>
      </form>
      {error && <p className="mt-4 text-danger" role="alert">{error}</p>}
      {order && (
        <section className="mt-8 rounded-card border border-border bg-surface p-5" aria-live="polite">
          <h2 className="font-heading text-xl">{order.code} · {formatPKR(order.totalPaisa)}</h2>
          <p className="text-sm text-muted">{order.items.map((i) => `${i.qty} × ${i.label}`).join(", ")}</p>
          {(order.status === "on_hold" || order.status === "cancelled") && (
            <p className="mt-3 rounded bg-danger/10 p-2 text-danger">{STAGE_LABELS[order.status]}</p>
          )}
          <ol className="mt-5 flex flex-col gap-4 border-l-2 border-border pl-5">
            {FLOW.map((s) => {
              const h = reached(s);
              return (
                <li key={s} className="relative">
                  <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${h ? "bg-primary" : "bg-border"}`} />
                  <p className={h ? "font-medium" : "text-muted"}>{STAGE_LABELS[s]}</p>
                  {h && <p className="text-xs text-muted">{new Date(h.at).toLocaleString("en-PK")}{h.note && ` · ${h.note}`}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </main>
  );
}

export default function TrackPage() {
  return (
    <Suspense>
      <Track />
    </Suspense>
  );
}
