import type { Order } from "./store.js";
import { STAGE_LABELS } from "./stages.js";

/** 03001234567 -> 923001234567 (the format wa.me needs). */
export function toInternational(phone: string): string {
  return `92${phone.slice(1)}`;
}

/** A click-to-chat link that opens WhatsApp with the status message already typed. */
export function statusMessageLink(order: Order, webOrigin: string): string {
  const text =
    `Assalam-o-Alaikum ${order.customerName}! Your FrameQuote order ${order.code} is now: ` +
    `${STAGE_LABELS[order.status]}. Track it here: ${webOrigin}/track?code=${order.code}`;
  return `https://wa.me/${toInternational(order.phone)}?text=${encodeURIComponent(text)}`;
}
