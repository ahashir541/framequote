"use client";

import { ShopLink } from "@/components/shop/ShopContext";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import type { FrameProduct } from "@framequote/types";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";

/** Price of one piece after the quantity discount, rounded to whole paisa. */
function unitPrice(pricePaisa: number, discountPercent: number): number {
  return Math.round((pricePaisa * (100 - discountPercent)) / 100);
}

/**
 * Lets the buyer choose a standard size, shows the price and the quantity
 * discounts for that size, and links to the studio with the frame and size
 * already chosen. Prices here are from the mock catalog; the final price is
 * always calculated again by the server when an order is placed.
 */
export function SizePicker({ frame }: { frame: FrameProduct }) {
  const [sizeId, setSizeId] = useState(frame.sizes[0].id);
  const size = frame.sizes.find((option) => option.id === sizeId) ?? frame.sizes[0];
  const studioLink = `/studio?moulding=${frame.id}&size=${size.widthIn}x${size.heightIn}`;

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="font-medium">Size (artwork, inches)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {frame.sizes.map((option) => (
            <label
              key={option.id}
              className={cn(
                "flex cursor-pointer flex-col rounded-lg border-2 px-3 py-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ring",
                option.id === sizeId ? "border-primary bg-primary/5" : "border-border hover:border-muted",
              )}
            >
              {/* The real radio button is hidden visually; the whole box acts as the button */}
              <input
                type="radio"
                name="size"
                value={option.id}
                checked={option.id === sizeId}
                onChange={() => setSizeId(option.id)}
                className="sr-only"
              />
              <span className="font-medium">{option.label}</span>
              <span className="text-sm text-muted">{formatPKR(option.pricePaisa)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="text-sm text-muted">Price for one {size.label} frame</p>
        <p className="font-display text-3xl font-semibold">{formatPKR(size.pricePaisa)}</p>
      </div>

      <div>
        <h2 className="font-medium">Quantity price breaks</h2>
        <table className="mt-2 w-full text-left text-sm">
          <caption className="sr-only">Price per frame for {size.label} by quantity</caption>
          <thead className="text-muted">
            <tr className="border-b border-border">
              <th scope="col" className="py-2 font-medium">Quantity</th>
              <th scope="col" className="py-2 font-medium">Price each</th>
              <th scope="col" className="py-2 font-medium">You save</th>
            </tr>
          </thead>
          <tbody>
            {frame.quantityBreaks.map((tier, index) => {
              const next = frame.quantityBreaks[index + 1];
              const range = next ? `${tier.minQty}–${next.minQty - 1}` : `${tier.minQty}+`;
              return (
                <tr key={tier.minQty} className="border-b border-border last:border-0">
                  <td className="py-2">{range}</td>
                  <td className="py-2 font-medium">{formatPKR(unitPrice(size.pricePaisa, tier.discountPercent))}</td>
                  <td className="py-2 text-muted">{tier.discountPercent ? `${tier.discountPercent}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2">
        <ShopLink href={studioLink} className={buttonClasses("primary", "lg", "w-full")}>
          Customise this frame
        </ShopLink>
        <p className="text-sm text-muted">
          Change the size, add a mat or choose the glass in the studio. You see the exact price before you order.
        </p>
      </div>
    </div>
  );
}
