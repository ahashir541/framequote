import { FramedArt, outerSize } from "@/components/studio/FramedArt";
import type { CartItem } from "@/lib/cart";
import { formatPKR } from "@/lib/format";

/** One frame in the cart: a small preview, the price, and how the price is made up. */
export function CartLine({ item, onRemove }: { item: CartItem; onRemove: () => void }) {
  const { breakdown } = item;
  const { w, h } = outerSize(item.look);

  // Very small frames cost less than our minimum price, so the difference is added as its own line.
  const beforeDiscount = Math.round(breakdown.unitPricePaisa / (1 - breakdown.discountPct / 100));
  const minimumTopUp = beforeDiscount - breakdown.subtotalPaisa;

  const parts = [
    { label: "Frame moulding", paisa: breakdown.mouldingPaisa },
    { label: "Mat", paisa: breakdown.matPaisa },
    { label: "Glass", paisa: breakdown.glazingPaisa },
    { label: "Labour", paisa: breakdown.labourPaisa },
    { label: "Hanging", paisa: breakdown.hardwarePaisa },
    { label: "Added to reach the minimum price", paisa: minimumTopUp },
  ].filter((part) => part.paisa >= 100); // hides empty lines and rounding of less than Rs 1

  return (
    <li className="rounded-card border border-border bg-surface p-4">
      <div className="flex gap-4">
        <div aria-hidden="true" className="grid size-24 shrink-0 place-items-center rounded-lg bg-stage-hover p-2">
          <FramedArt look={item.look} style={w >= h ? { width: "100%" } : { height: "5rem" }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{item.label}</p>
          <p className="text-sm break-words text-muted">Picture: {item.picture?.title ?? "none chosen"}</p>
          <p className="text-sm text-muted">
            {breakdown.qty} × {formatPKR(breakdown.unitPricePaisa)}
          </p>
          <p className="mt-1 font-semibold">{formatPKR(breakdown.totalPaisa)}</p>
        </div>
        <button type="button" onClick={onRemove} aria-label={`Remove ${item.label}`} className="h-11 self-start px-2 text-sm text-danger underline">
          Remove
        </button>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer py-1 text-primary underline">Price breakdown</summary>
        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-muted">
          {parts.map((part) => (
            <div key={part.label} className="contents">
              <dt>{part.label}</dt>
              <dd className="text-right">{formatPKR(part.paisa)}</dd>
            </div>
          ))}
          {breakdown.discountPct > 0 && (
            <div className="contents">
              <dt>Quantity discount</dt>
              <dd className="text-right">−{breakdown.discountPct}%</dd>
            </div>
          )}
          <div className="contents font-medium text-fg">
            <dt>Price each</dt>
            <dd className="text-right">{formatPKR(breakdown.unitPricePaisa)}</dd>
          </div>
        </dl>
      </details>
    </li>
  );
}
