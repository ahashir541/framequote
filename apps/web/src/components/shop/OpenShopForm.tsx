"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { saveLogin } from "@/lib/admin-login";
import { apiFetch } from "@/lib/client-api";
import type { Shop } from "@/lib/shop";

/** Opens a new shop and takes the owner straight to its admin panel. */
export function OpenShopForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError(undefined);
    try {
      const shop = await apiFetch<Shop>("/shops", { method: "POST", json: form });
      saveLogin({ "x-admin-email": form.email, "x-admin-key": form.password }, shop.slug);
      router.push(`/s/${shop.slug}/admin`);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-6">
      <Input name="name" label="Shop name" required minLength={3} maxLength={40} hint="Your shop's address is made from this name." />
      <Input name="tagline" label="One line about your shop (optional)" maxLength={120} />
      <Input name="city" label="City" required minLength={2} />
      <Input name="whatsapp" label="WhatsApp number" type="tel" placeholder="03XX-XXXXXXX" required pattern="03\d{2}-?\d{7}" />
      <Input name="email" label="Email" type="email" autoComplete="username" required />
      <Input name="password" label="Password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 letters or numbers. You log in with it." />
      {error && <p role="alert" className="text-danger">{error}</p>}
      <Button type="submit" size="lg" disabled={busy}>{busy ? "Opening your shop…" : "Open my shop"}</Button>
    </form>
  );
}
