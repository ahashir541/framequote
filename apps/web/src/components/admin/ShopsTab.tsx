"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { AdminHeaders } from "@/lib/admin-login";
import { apiFetch } from "@/lib/client-api";
import type { Shop } from "@/lib/shop";

type ManagedShop = Shop & { ownerEmail: string; createdAt: string };

/** All shops on the website. Only the main admin sees this. A paused shop shows "closed" to everyone. */
export function ShopsTab({ adminHeaders }: { adminHeaders: AdminHeaders }) {
  const [shops, setShops] = useState<ManagedShop[]>();
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    try {
      setShops(await apiFetch<ManagedShop[]>("/admin/shops", { headers: adminHeaders }));
    } catch (problem) {
      setError((problem as Error).message);
    }
  }, [adminHeaders]);
  useEffect(() => {
    load();
  }, [load]);

  async function setActive(shop: ManagedShop, active: boolean) {
    setError(undefined);
    try {
      await apiFetch(`/admin/shops/${shop.slug}`, { method: "PATCH", headers: adminHeaders, json: { active } });
      await load();
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  return (
    <div className="mt-6">
      {error && <p role="alert" className="text-danger">{error}</p>}
      {shops?.length === 0 && <p className="text-muted">No shops yet. Owners open one at /start.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {shops?.map((shop) => (
          <li key={shop.slug} className="flex items-start justify-between gap-4 rounded-card border border-border bg-surface p-5">
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold">{shop.name}{!shop.active && " (paused)"}</p>
              <p className="text-sm break-words text-muted">{shop.city} · {shop.ownerEmail}</p>
              <p className="text-sm text-muted">Opened {new Date(shop.createdAt).toLocaleDateString("en-GB")}</p>
              <Link href={`/s/${shop.slug}`} className="mt-2 inline-block text-sm underline">/s/{shop.slug}</Link>
            </div>
            <Button size="sm" variant={shop.active ? "ghost" : "primary"} onClick={() => setActive(shop, !shop.active)}>
              {shop.active ? "Pause" : "Open again"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
