"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useState, type FormEvent } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCart } from "@/lib/cart";
import { apiFetch } from "@/lib/client-api";
import { formatPKR } from "@/lib/format";

type Placed = { code: string; totalPaisa: number; giftToken?: string };

/** Shrinks a photo to 600 px wide JPEG so it fits in the order. */
function shrink(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 600 / img.width);
      const c = document.createElement("canvas");
      c.width = img.width * scale;
      c.height = img.height * scale;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.7));
    };
    img.src = URL.createObjectURL(file);
  });
}

export default function CartPage() {
  const { items, remove, clear } = useCart();
  const [isGift, setIsGift] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [placed, setPlaced] = useState<Placed & { qr?: string }>();

  const total = items.reduce((s, i) => s + i.unitPricePaisa * i.qty, 0);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError(undefined);
    try {
      const order = await apiFetch<Placed>("/orders", {
        method: "POST",
        json: {
          customer: { name: f.name, phone: f.phone, address: f.address, city: f.city },
          payment: f.payment,
          // Only ids and sizes are sent. The server works out every price again.
          items: items.map((i) => ({ label: i.label, mouldingSku: i.mouldingSku, matSku: i.matSku, glazingSku: i.glazingSku, hardwareSku: i.hardwareSku, widthMm: i.widthMm, heightMm: i.heightMm, matBorderMm: i.matBorderMm, matLayers: i.matLayers, qty: i.qty })),
          gift: isGift ? { from: f.from, to: f.to, message: f.message, photo } : undefined,
        },
      });
      const qr = order.giftToken
        ? await QRCode.toDataURL(`${window.location.origin}/gift/${order.giftToken}`, { width: 240, margin: 1 })
        : undefined;
      setPlaced({ ...order, qr });
      clear();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (placed)
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <h1 className="font-heading text-3xl">Thank you! 🎉</h1>
        <p className="mt-3">Your order number is</p>
        <p className="font-heading text-4xl text-primary">{placed.code}</p>
        <p className="mt-2 text-muted">Total {formatPKR(placed.totalPaisa)}. Keep this number to track your order.</p>
        {placed.qr && (
          <div className="mt-8 rounded-card border-2 border-dashed border-accent bg-surface p-6">
            <h2 className="font-heading text-xl">🎁 Your gift QR sticker</h2>
            <p className="mt-1 text-sm text-muted">We print this on the back of the frame. When they scan it, your message appears.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={placed.qr} alt="Gift QR code" className="mx-auto mt-4" width={240} height={240} />
            <Link href={`/gift/${placed.giftToken}`} className="mt-2 inline-block text-sm underline">Preview the surprise</Link>
          </div>
        )}
        <Link href={`/track?code=${placed.code}`} className={buttonClasses("primary", "lg", "mt-8")}>Track my order</Link>
      </main>
    );

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 lg:grid-cols-2">
      <section>
        <h1 className="font-heading text-3xl">Your cart</h1>
        {items.length === 0 ? (
          <p className="mt-4 text-muted">
            Your cart is empty. <Link href="/studio" className="underline">Design a frame</Link>
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4">
                <span className="h-10 w-10 rounded" style={{ background: i.swatch }} />
                <div className="flex-1">
                  <p className="font-medium">{i.label}</p>
                  <p className="text-sm text-muted">Qty {i.qty} × {formatPKR(i.unitPricePaisa)}</p>
                </div>
                <button className="text-sm text-danger underline" onClick={() => remove(i.id)}>Remove</button>
              </li>
            ))}
            <li className="text-right font-heading text-2xl">Total {formatPKR(total)}</li>
          </ul>
        )}
      </section>

      {items.length > 0 && (
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
          <h2 className="font-heading text-xl">Checkout</h2>
          <Input name="name" label="Full name" required minLength={2} />
          <Input name="phone" label="Phone" placeholder="03XX-XXXXXXX" required pattern="03\d{2}-?\d{7}" hint="We use it for delivery and tracking." />
          <Input name="address" label="Address" required minLength={5} />
          <Input name="city" label="City" required />
          <fieldset className="flex gap-4 text-sm">
            <legend className="mb-1 font-medium">Payment</legend>
            <label><input type="radio" name="payment" value="cod" defaultChecked /> Cash on delivery</label>
            <label><input type="radio" name="payment" value="bank_transfer" /> Bank transfer</label>
          </fieldset>

          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} /> 🎁 Send as a gift with a QR surprise
          </label>
          {isGift && (
            <div className="flex flex-col gap-3 rounded-lg bg-stage p-4">
              <Input name="from" label="From" required />
              <Input name="to" label="To" required />
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Secret message
                <textarea name="message" required maxLength={500} rows={3} className="rounded-lg border border-muted bg-surface p-3 text-base" />
              </label>
              <label className="text-sm">
                Hidden photo (optional):{" "}
                <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && setPhoto(await shrink(e.target.files[0]))} />
              </label>
            </div>
          )}
          {error && <p className="text-danger" role="alert">{error}</p>}
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Placing order…" : "Place order"}</Button>
        </form>
      )}
    </main>
  );
}
