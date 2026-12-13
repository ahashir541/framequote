"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useState, type FormEvent } from "react";
import { CartLine } from "@/components/cart/CartLine";
import { OrderPlaced, type PlacedOrder } from "@/components/cart/OrderPlaced";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCart } from "@/lib/cart";
import { ApiFetchError, apiFetch, type Breakdown } from "@/lib/client-api";
import { formatPKR } from "@/lib/format";

/** The API's answer when a price is not the one the buyer saw (status 409). */
type PriceChanged = { totalPaisa: number; breakdowns: Breakdown[] };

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
  const { items, totalPaisa, remove, updatePrices, clear } = useCart();
  const [isGift, setIsGift] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [oldTotal, setOldTotal] = useState<number>(); // set when the price changed and the buyer must confirm
  const [placed, setPlaced] = useState<PlacedOrder>();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError(undefined);
    setOldTotal(undefined);
    try {
      const order = await apiFetch<PlacedOrder>("/orders", {
        method: "POST",
        json: {
          customer: { name: f.name, phone: f.phone, address: f.address, city: f.city },
          payment: f.payment,
          // Only ids and sizes are sent. The server works out every price again.
          items: items.map((item) => ({ ...item.request, label: item.label })),
          // Not used as the price: the server only checks that the buyer saw the right total.
          expectedTotalPaisa: totalPaisa,
          gift: isGift ? { from: f.from, to: f.to, message: f.message, photo } : undefined,
        },
      });
      const qr = order.giftToken
        ? await QRCode.toDataURL(`${window.location.origin}/gift/${order.giftToken}`, { width: 240, margin: 1 })
        : undefined;
      setPlaced({ ...order, qr });
      clear();
    } catch (err) {
      if (err instanceof ApiFetchError && err.message === "Price changed") {
        setOldTotal(totalPaisa);
        updatePrices((err.data as PriceChanged).breakdowns);
      } else if (err instanceof ApiFetchError) {
        setError(err.message === "Invalid order" ? "Please check your details and try again." : err.message);
      } else {
        setError("We could not reach the shop. Your cart is safe, please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (placed) return <OrderPlaced order={placed} />;

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-8 px-gutter py-8 lg:grid-cols-2">
      <section>
        <h1 className="font-display text-3xl font-semibold">Your cart</h1>
        {items.length === 0 ? (
          <p className="mt-4 text-muted">
            Your cart is empty. <Link href="/studio" className="underline">Design a frame</Link>
          </p>
        ) : (
          <>
            <ul className="mt-4 flex flex-col gap-3">
              {items.map((item) => (
                <CartLine
                  key={item.id}
                  item={item}
                  onRemove={() => {
                    remove(item.id);
                    setOldTotal(undefined);
                  }}
                />
              ))}
            </ul>
            <p className="mt-4 text-right font-display text-2xl font-semibold">Total {formatPKR(totalPaisa)}</p>
          </>
        )}
      </section>

      {items.length > 0 && (
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
          <h2 className="font-display text-xl font-semibold">Checkout</h2>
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
          {oldTotal !== undefined && (
            <div role="alert" className="rounded-lg border-2 border-accent bg-accent/10 p-4">
              <p className="font-medium">The price has changed</p>
              <p className="mt-1 text-sm">
                Your total was {formatPKR(oldTotal)}. It is now <strong>{formatPKR(totalPaisa)}</strong>. Nothing has been ordered yet.
              </p>
            </div>
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Placing order…" : oldTotal !== undefined ? `Accept ${formatPKR(totalPaisa)} and order` : "Place order"}
          </Button>
        </form>
      )}
    </div>
  );
}
