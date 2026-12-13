"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiFetch, STAGE_LABELS, type OrderStage } from "@/lib/client-api";
import { Timeline, type TimelineEntry } from "./Timeline";

type TrackedOrder = {
  code: string;
  status: OrderStage;
  timeline: TimelineEntry[];
  items: { label: string; qty: number }[];
};

/** Turns an API error into a message a customer can understand. */
function friendlyMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message === "Order not found") return "No order matches that number and phone. Please check both.";
  if (message === "Invalid request") return "Please write the phone like 03XX-XXXXXXX.";
  if (message.startsWith("Too many")) return message;
  return "We could not check your order right now. Please try again.";
}

export function TrackForm({ defaultCode }: { defaultCode: string }) {
  const [order, setOrder] = useState<TrackedOrder>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    setOrder(undefined);
    try {
      const json = { code: form.get("code"), phone: form.get("phone") };
      setOrder(await apiFetch<TrackedOrder>("/track", { method: "POST", json }));
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        <Input name="code" label="Order number" placeholder="FQ-1001" defaultValue={defaultCode} required minLength={4} maxLength={12} autoCapitalize="characters" />
        <Input name="phone" type="tel" label="Phone used for the order" placeholder="03XX-XXXXXXX" autoComplete="tel-national" required />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Checking…" : "Track order"}</Button>
      </form>

      {error && <p className="mt-4 text-danger" role="alert">{error}</p>}

      <div aria-live="polite">
        {order && (
          <section className="mt-8 rounded-card border border-border bg-surface p-5">
            <h2 className="font-display text-2xl font-semibold">{order.code}</h2>
            <p className="mt-1 text-sm text-muted">{order.items.map((item) => `${item.qty} × ${item.label}`).join(", ")}</p>
            {(order.status === "on_hold" || order.status === "cancelled") && (
              <p className="mt-4 rounded-lg bg-danger/10 px-4 py-2 font-medium text-danger">
                {order.status === "on_hold" ? "This order is on hold. We will contact you." : `${STAGE_LABELS.cancelled}. This order will not be made.`}
              </p>
            )}
            <Timeline timeline={order.timeline} />
          </section>
        )}
      </div>
    </>
  );
}
