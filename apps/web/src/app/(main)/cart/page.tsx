"use client";

import { ShopLink, useShop } from "@/components/shop/ShopContext";
import QRCode from "qrcode";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { CartLine } from "@/components/cart/CartLine";
import { OrderPlaced, type PlacedOrder } from "@/components/cart/OrderPlaced";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCart } from "@/lib/cart";
import { ApiFetchError, apiFetch, type Breakdown } from "@/lib/client-api";
import { formatPKR } from "@/lib/format";
import { shopPage } from "@/lib/shop";
import { shrinkPhoto } from "@/lib/shrink-photo";

/** The API's answer when a price is not the one the buyer saw (status 409). */
type PriceChanged = { totalPaisa: number; breakdowns: Breakdown[] };

export default function CartPage() {
  const shop = useShop();
  const { items, totalPaisa, remove, updatePrices, clear } = useCart();
  const [isGift, setIsGift] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [oldTotal, setOldTotal] = useState<number>(); // set when the price changed and the buyer must confirm
  const [placed, setPlaced] = useState<PlacedOrder>();
  const [bankTransfer, setBankTransfer] = useState(false);

  // Bank transfer is only offered when the shop has filled in its bank details.
  useEffect(() => {
    apiFetch<{ bankTransfer: boolean }>("/payment")
      .then((r) => setBankTransfer(r.bankTransfer))
      .catch(() => setBankTransfer(false));
  }, []);

  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPhoto(undefined);
    setError(undefined);
    try {
      if (file) setPhoto(await shrinkPhoto(file, 600));
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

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
          notes: f.notes || undefined,
          payment: f.payment,
          // Only ids and sizes are sent. The server works out every price again.
          items: items.map((item) => ({ ...item.request, label: item.label, picture: item.picture })),
          // Not used as the price: the server only checks that the buyer saw the right total.
          expectedTotalPaisa: totalPaisa,
          gift: isGift ? { from: f.from, to: f.to, message: f.message, photo } : undefined,
        },
      });
      const qr = order.giftToken
        ? await QRCode.toDataURL(`${window.location.origin}${shopPage(shop?.slug, `/gift/${order.giftToken}`)}`, { width: 240, margin: 1 })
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
            Your cart is empty. <ShopLink href="/studio" className="underline">Design a frame</ShopLink>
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
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Notes for the shop (optional)
            <textarea name="notes" maxLength={300} rows={2} placeholder="For example: please call before delivery" className="rounded-lg border border-muted bg-surface p-3 text-base placeholder:text-muted" />
          </label>
          <fieldset className="flex gap-4 text-sm">
            <legend className="mb-1 font-medium">Payment</legend>
            <label><input type="radio" name="payment" value="cod" defaultChecked /> Cash on delivery</label>
            {bankTransfer && <label><input type="radio" name="payment" value="bank_transfer" /> Bank transfer</label>}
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
                <input type="file" accept="image/*" onChange={pickPhoto} />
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
