"use client";

import { useState } from "react";
import type { AdminHeaders } from "@/lib/admin-login";
import { apiFetch, type QuoteRequest } from "@/lib/client-api";
import type { OrderPicture } from "@/lib/cart";

export type AdminOrderItem = { label: string; request: QuoteRequest; breakdown: { qty: number }; picture?: OrderPicture };

type Props = { code: string; items: AdminOrderItem[]; names: Map<string, string>; adminHeaders: AdminHeaders };

/** Everything the workshop needs to make each frame of an order. */
export function OrderItems({ code, items, names, adminHeaders }: Props) {
  const [error, setError] = useState<string>();
  const nameOf = (sku?: string) => (sku && sku !== "glz-none" ? (names.get(sku) ?? sku) : "None");

  function matOf({ matSku, matLayers, matBorderMm }: QuoteRequest) {
    if (!matSku || !matLayers) return "None";
    return `${nameOf(matSku)}, ${matLayers === 2 ? "double" : "single"}, ${Number((matBorderMm / 25.4).toFixed(1))} in wide`;
  }

  async function download(line: number) {
    setError(undefined);
    try {
      const { url, fileName } = await apiFetch<{ url: string; fileName: string }>(`/admin/orders/${code}/pictures/${line}`, { headers: adminHeaders });
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <ul className="flex min-w-56 flex-col gap-3">
      {items.map((item, line) => (
        <li key={line}>
          <p className="font-medium">{item.breakdown.qty} × {item.label}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-muted">
            <dt>Picture:</dt>
            <dd className="break-words">
              {item.picture?.title ?? "Not chosen, ask the customer"}
              {item.picture?.uploadId && (
                <button type="button" onClick={() => download(line)} className="ml-2 text-primary underline">Download</button>
              )}
            </dd>
            <dt>Mat:</dt><dd>{matOf(item.request)}</dd>
            <dt>Glass:</dt><dd>{nameOf(item.request.glazingSku)}</dd>
            <dt>Hanging:</dt><dd>{nameOf(item.request.hardwareSku)}</dd>
          </dl>
        </li>
      ))}
      {error && <li role="alert" className="text-danger">{error}</li>}
    </ul>
  );
}
