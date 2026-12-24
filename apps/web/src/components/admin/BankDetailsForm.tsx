"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { AdminHeaders } from "@/lib/admin-login";
import { apiFetch } from "@/lib/client-api";

/** Where customers send the money for a bank transfer. Empty: checkout only offers cash on delivery. */
export function BankDetailsForm({ adminHeaders }: { adminHeaders: AdminHeaders }) {
  const [saved, setSaved] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  useEffect(() => {
    apiFetch<{ bankDetails: string }>("/admin/bank-details", { headers: adminHeaders })
      .then((r) => setSaved(r.bankDetails))
      .catch((e: Error) => setMessage({ ok: false, text: e.message }));
  }, [adminHeaders]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const bankDetails = String(new FormData(event.currentTarget).get("bank")).trim();
    setBusy(true);
    try {
      await apiFetch("/admin/bank-details", { method: "PUT", headers: adminHeaders, json: { bankDetails } });
      setMessage({ ok: true, text: bankDetails ? "Saved. Customers can pay by bank transfer now." : "Saved. Customers can only pay cash on delivery now." });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <h2 className="font-display text-xl">Bank transfer</h2>
      {saved !== undefined && (
        <form onSubmit={save} onChange={() => setMessage(undefined)} className="mt-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Your bank details
            <textarea
              name="bank"
              rows={4}
              maxLength={300}
              defaultValue={saved}
              placeholder={"Bank name\nAccount title\nAccount number or IBAN"}
              className="rounded-lg border border-muted bg-surface p-3 text-base font-normal placeholder:text-muted"
            />
          </label>
          <p className="mt-1 text-sm text-muted">
            Customers who choose bank transfer see this after they order. Leave it empty to take only cash on delivery.
          </p>
          <Button type="submit" size="sm" className="mt-3" disabled={busy}>{busy ? "Saving…" : "Save bank details"}</Button>
        </form>
      )}
      {message && <p role="status" className={message.ok ? "mt-2 text-sm text-success" : "mt-2 text-sm text-danger"}>{message.text}</p>}
    </section>
  );
}
