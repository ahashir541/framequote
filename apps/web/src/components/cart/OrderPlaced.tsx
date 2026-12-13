import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { formatPKR } from "@/lib/format";

export type PlacedOrder = { code: string; totalPaisa: number; giftToken?: string; qr?: string };

/** Shown after checkout: the order number, the gift QR code if there is one, and a link to track it. */
export function OrderPlaced({ order }: { order: PlacedOrder }) {
  return (
    <div className="mx-auto max-w-xl px-gutter py-12 text-center" role="status">
      <h1 className="font-display text-3xl font-semibold">Thank you! 🎉</h1>
      <p className="mt-3">Your order number is</p>
      <p className="font-display text-4xl font-semibold text-primary">{order.code}</p>
      <p className="mt-2 text-muted">Total {formatPKR(order.totalPaisa)}. Keep this number to track your order.</p>
      {order.qr && (
        <div className="mt-8 rounded-card border-2 border-dashed border-accent bg-surface p-6">
          <h2 className="font-display text-xl font-semibold">🎁 Your gift QR sticker</h2>
          <p className="mt-1 text-sm text-muted">We print this on the back of the frame. When they scan it, your message appears.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={order.qr} alt="Gift QR code" className="mx-auto mt-4" width={240} height={240} />
          <Link href={`/gift/${order.giftToken}`} className="mt-2 inline-block text-sm underline">Preview the surprise</Link>
        </div>
      )}
      <Link href={`/track?code=${order.code}`} className={buttonClasses("primary", "lg", "mt-8")}>Track this order</Link>
    </div>
  );
}
