"use client";

import { useCallback, useEffect, useState } from "react";
import { MaterialsTab } from "@/components/admin/MaterialsTab";
import { ShopsTab } from "@/components/admin/ShopsTab";
import { ShopLink, useShop } from "@/components/shop/ShopContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { forgetLogin, savedLogin, saveLogin, type AdminHeaders } from "@/lib/admin-login";
import { apiFetch, FLOW, STAGE_LABELS, type OrderStage } from "@/lib/client-api";
import { formatPKR } from "@/lib/format";

type AdminOrder = {
  code: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  status: OrderStage;
  totalPaisa: number;
  items: { label: string; breakdown: { qty: number } }[];
  gift?: { to: string };
  whatsappUrl: string;
};

/** The next stages an admin can pick, same rules as the API. */
function nextStages(s: OrderStage): OrderStage[] {
  if (s === "delivered" || s === "cancelled" || s === "on_hold") return [];
  const next = FLOW[FLOW.indexOf(s) + 1];
  const out: OrderStage[] = next ? [next] : [];
  out.push("on_hold");
  if (FLOW.indexOf(s) < FLOW.indexOf("shipped")) out.push("cancelled");
  return out;
}

export default function AdminPage() {
  const shop = useShop(); // undefined for the main admin
  const [login, setLogin] = useState<AdminHeaders>();
  const [orders, setOrders] = useState<AdminOrder[]>();
  const [error, setError] = useState<string>();
  const [tab, setTab] = useState<"orders" | "materials" | "shops">("orders");
  const [notify, setNotify] = useState<AdminOrder>();

  const load = useCallback(async (headers: AdminHeaders) => {
    try {
      setOrders(await apiFetch<AdminOrder[]>("/admin/orders", { headers }));
      setLogin(headers);
      saveLogin(headers);
      setError(undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    const saved = savedLogin();
    if (saved) load(saved);
  }, [load]);

  async function move(o: AdminOrder, to: OrderStage, resumeTo?: OrderStage) {
    try {
      const updated = await apiFetch<AdminOrder>(`/admin/orders/${o.code}/status`, {
        method: "PATCH",
        headers: login,
        json: { to: resumeTo ?? to },
      });
      setNotify(updated);
      await load(login!);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function logOut() {
    forgetLogin();
    setLogin(undefined);
    setOrders(undefined);
    setNotify(undefined);
  }

  if (!login)
    return (
      <div className="mx-auto max-w-sm px-4 py-12">
        <h1 className="font-display text-3xl">Admin login</h1>
        <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          load({ "x-admin-email": String(form.get("email")), "x-admin-key": String(form.get("password")) });
        }}>
          <Input name="email" type="email" label="Email" autoComplete="username" required />
          <Input name="password" type="password" label="Password" autoComplete="current-password" required />
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button type="submit">Log in</Button>
        </form>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl">Admin panel</h1>
          {shop && (
            <p className="text-sm text-muted">
              Your shop&apos;s address: <ShopLink href="/" className="underline">/s/{shop.slug}</ShopLink>
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {tab === "orders" && <Button variant="ghost" onClick={() => load(login)}>Refresh</Button>}
          <Button variant="ghost" onClick={logOut}>Log out</Button>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button size="sm" variant={tab === "orders" ? "primary" : "secondary"} aria-pressed={tab === "orders"} onClick={() => setTab("orders")}>Orders</Button>
        <Button size="sm" variant={tab === "materials" ? "primary" : "secondary"} aria-pressed={tab === "materials"} onClick={() => setTab("materials")}>Materials and prices</Button>
        {!shop && <Button size="sm" variant={tab === "shops" ? "primary" : "secondary"} aria-pressed={tab === "shops"} onClick={() => setTab("shops")}>Shops</Button>}
      </div>
      {tab === "materials" && <MaterialsTab adminHeaders={login} />}
      {tab === "shops" && <ShopsTab adminHeaders={login} />}
      {tab === "orders" && <>
      {orders && (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          {[
            ["Orders", String(orders.length)],
            ["Revenue", formatPKR(orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.totalPaisa, 0))],
            ["In progress", String(orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length)],
            ["Delivered", String(orders.filter((o) => o.status === "delivered").length)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-card border border-border bg-surface p-5 transition hover:-translate-y-1 hover:shadow-lg">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-1 font-display text-2xl">{value}</p>
            </div>
          ))}
        </div>
      )}
      {error && <p className="mt-2 text-danger">{error}</p>}
      {notify && (
        <div className="mt-4 flex items-center justify-between rounded-card border border-success bg-success/10 p-4" role="status">
          <span>{notify.code} is now <b>{STAGE_LABELS[notify.status]}</b>. Let the customer know:</span>
          <a href={notify.whatsappUrl} target="_blank" rel="noreferrer" className="rounded-full bg-[#25D366] px-4 py-2 font-medium text-white" onClick={() => setNotify(undefined)}>
            Send WhatsApp update
          </a>
        </div>
      )}
      {orders?.length === 0 && <p className="mt-6 text-muted">No orders yet.</p>}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-3xl text-left text-sm [&_td]:py-3 [&_td]:pr-4 [&_th]:pr-4">
          <thead className="border-b border-border text-muted">
            <tr><th className="py-2">Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Move to</th></tr>
          </thead>
          <tbody>
            {orders?.map((o) => (
              <tr key={o.code} className="border-b border-border align-top">
                <td className="font-medium whitespace-nowrap">{o.code}{o.gift && " 🎁"}</td>
                <td className="max-w-64">
                  {o.customerName}<br />
                  <span className="text-muted">{o.phone}</span>
                  <address className="not-italic break-words">{o.address}, {o.city}</address>
                  {o.notes && <p className="mt-1 break-words"><strong>Note:</strong> {o.notes}</p>}
                </td>
                <td>{o.items.map((i) => `${i.breakdown.qty} × ${i.label}`).join(", ")}</td>
                <td>{formatPKR(o.totalPaisa)}</td>
                <td>{STAGE_LABELS[o.status]}</td>
                <td className="flex flex-wrap gap-2">
                  {nextStages(o.status).map((s) => (
                    <Button key={s} size="sm" variant={s === "cancelled" ? "ghost" : "secondary"} onClick={() => move(o, s)}>
                      {STAGE_LABELS[s]}
                    </Button>
                  ))}
                  {o.status === "on_hold" && <ResumeButton onResume={(s) => move(o, s, s)} />}
                  <a href={o.whatsappUrl} target="_blank" rel="noreferrer" className="self-center text-[#128C7E] underline">WhatsApp</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>}
    </div>
  );
}

function ResumeButton({ onResume }: { onResume: (s: OrderStage) => void }) {
  return (
    <select className="h-10 rounded-full border border-muted bg-surface px-2" defaultValue="" onChange={(e) => e.target.value && onResume(e.target.value as OrderStage)}>
      <option value="" disabled>Resume at…</option>
      {FLOW.slice(0, 5).map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
    </select>
  );
}
