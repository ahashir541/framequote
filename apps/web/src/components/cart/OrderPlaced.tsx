import { ShopLink, useShop } from "@/components/shop/ShopContext";
import { buttonClasses } from "@/components/ui/Button";
import { useEffect } from "react";
import { formatPKR } from "@/lib/format";

/** The main shop's WhatsApp number, for example 923001234567. Without it the button is not shown. */
const MAIN_WHATSAPP = process.env.NEXT_PUBLIC_SHOP_WHATSAPP;

/** Opens a chat with the shop, with the order already typed. The order itself is already saved. */
function shopChatLink(order: PlacedOrder, whatsapp: string) {
  const text = `Assalam-o-Alaikum! I placed order ${order.code} on your website. Total: ${formatPKR(order.totalPaisa)}. Please confirm it.`;
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
}

export type PlacedOrder = { code: string; totalPaisa: number; giftToken?: string; bankDetails?: string; qr?: string };

/** Shown after checkout: the order number, the gift QR code if there is one, and a link to track it. */
export function OrderPlaced({ order }: { order: PlacedOrder }) {
  const shop = useShop();
  // The button was at the bottom of a long form. Go up, so the order number is not missed.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const whatsapp = shop ? shop.whatsapp : MAIN_WHATSAPP;
  return (
    <div className="mx-auto max-w-xl px-gutter py-12 text-center" role="status">
      <h1 className="font-display text-3xl font-semibold">Thank you! 🎉</h1>
      <p className="mt-3">Your order number is</p>
      <p className="font-display text-4xl font-semibold text-primary">{order.code}</p>
      <p className="mt-2 text-muted">Total {formatPKR(order.totalPaisa)}. Keep this number to track your order.</p>
      {order.bankDetails && (
        <div className="mt-8 rounded-card border border-border bg-surface p-6 text-left">
          <h2 className="font-display text-xl font-semibold">Pay by bank transfer</h2>
          <p className="mt-1 text-sm text-muted">Send {formatPKR(order.totalPaisa)} to this account and write {order.code} as the reference. Save these details now.</p>
          <p className="mt-3 font-medium break-words whitespace-pre-line">{order.bankDetails}</p>
        </div>
      )}
      {order.qr && (
        <div className="mt-8 rounded-card border-2 border-dashed border-accent bg-surface p-6">
          <h2 className="font-display text-xl font-semibold">🎁 Your gift QR sticker</h2>
          <p className="mt-1 text-sm text-muted">We print this on the back of the frame. When they scan it, your message appears.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={order.qr} alt="Gift QR code" className="mx-auto mt-4" width={240} height={240} />
          <ShopLink href={`/gift/${order.giftToken}`} className="mt-2 inline-block text-sm underline">Preview the surprise</ShopLink>
        </div>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ShopLink href={`/track?code=${order.code}`} className={buttonClasses("primary", "lg")}>Track this order</ShopLink>
        {whatsapp && (
          <a href={shopChatLink(order, whatsapp)} target="_blank" rel="noreferrer" className={buttonClasses("secondary", "lg")}>
            Confirm on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
