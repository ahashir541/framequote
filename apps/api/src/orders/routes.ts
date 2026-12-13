import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { PricingError, price } from "@framequote/pricing";
import type { LoadPricingData } from "../pricing-data.js";
import { QuoteRequest } from "../routes/pricing.js";
import { Phone } from "./phone.js";
import { canMove } from "./stages.js";
import { newGiftToken, type Order, type OrderItem, type OrderStore } from "./store.js";
import { statusMessageLink } from "./whatsapp.js";

const CreateOrder = z
  .object({
    customer: z.object({
      name: z.string().trim().min(2).max(80),
      phone: Phone,
      address: z.string().trim().min(5).max(300),
      city: z.string().trim().min(2).max(60),
    }),
    payment: z.enum(["cod", "bank_transfer"]),
    items: z.array(QuoteRequest.extend({ label: z.string().max(120) })).min(1).max(20),
    gift: z
      .object({
        from: z.string().trim().min(1).max(60),
        to: z.string().trim().min(1).max(60),
        message: z.string().trim().min(1).max(500),
        // A small photo as a data URL (the web app shrinks it before sending).
        photo: z.string().startsWith("data:image/").max(400_000).optional(),
      })
      .optional(),
    // The total the buyer saw. It is only compared with our own price, never saved or charged.
    expectedTotalPaisa: z.number().int().min(0).optional(),
  })
  .strict();

const STAGES = ["confirmed", "printing", "assembly", "qc_packing", "shipped", "delivered", "on_hold", "cancelled"] as const;

/** What the buyer gets back right after placing an order. Tracking shows less: see tracking.ts. */
function publicView(o: Order) {
  return {
    code: o.code,
    customerName: o.customerName,
    city: o.city,
    status: o.status,
    history: o.history,
    items: o.items.map((i) => ({ label: i.label, qty: i.breakdown.qty, totalPaisa: i.breakdown.totalPaisa })),
    totalPaisa: o.totalPaisa,
    isGift: Boolean(o.gift),
    createdAt: o.createdAt,
  };
}

export function ordersRouter(load: LoadPricingData, store: OrderStore, webOrigin: string) {
  const router = Router();

  // Every price is recalculated here from the database; the client never sends a price.
  router.post("/orders", async (req, res, next) => {
    const parsed = CreateOrder.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid order", issues: parsed.error.issues });
    const { customer, payment, items, gift, expectedTotalPaisa } = parsed.data;

    try {
      const priced: OrderItem[] = [];
      for (const { label, ...request } of items) {
        const data = await load(request);
        if (!data) return res.status(404).json({ error: `Material not found for "${label}"` });
        const breakdown = price(request, data.materials, data.rules, { role: "customer", tiers: data.tiers });
        priced.push({ label, request, breakdown, priceRuleId: data.rules.id });
      }
      const totalPaisa = priced.reduce((sum, i) => sum + i.breakdown.totalPaisa, 0);

      // The price changed since the buyer filled the cart: send the new prices and let them decide.
      if (expectedTotalPaisa !== undefined && expectedTotalPaisa !== totalPaisa) {
        return res.status(409).json({ error: "Price changed", totalPaisa, breakdowns: priced.map((i) => i.breakdown) });
      }

      const order = await store.create({
        customerName: customer.name,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        payment,
        items: priced,
        totalPaisa,
        gift: gift && { ...gift, token: newGiftToken() },
      });
      res.status(201).json({ ...publicView(order), giftToken: order.gift?.token });
    } catch (err) {
      if (err instanceof PricingError) return res.status(400).json({ error: err.message });
      next(err);
    }
  });

  router.get("/gifts/:token", async (req, res) => {
    const order = await store.findGift(req.params.token);
    if (!order?.gift) return res.status(404).json({ error: "Gift not found" });
    const { from, to, message, photo } = order.gift;
    res.json({ from, to, message, photo, code: order.code, delivered: order.status === "delivered" });
  });

  // Admin routes: a shared key for the demo (Supabase Auth replaces this later).
  const adminOnly: RequestHandler = (req, res, next) => {
    // No ADMIN_KEY set means admin is switched off, never a built-in default.
    const key = process.env.ADMIN_KEY;
    if (!key) return res.status(503).json({ error: "Admin is not configured" });
    if (req.get("x-admin-key") !== key) return res.status(401).json({ error: "Admin key required" });
    next();
  };

  router.get("/admin/orders", adminOnly, async (_req, res) => {
    const orders = await store.list();
    res.json(orders.map((o) => ({ ...o, gift: o.gift && { ...o.gift, photo: undefined }, whatsappUrl: statusMessageLink(o, webOrigin) })));
  });

  router.patch("/admin/orders/:code/status", adminOnly, async (req, res) => {
    const order = await store.get(req.params.code as string);
    if (!order) return res.status(404).json({ error: "Order not found" });
    const body = z.object({ to: z.enum(STAGES), note: z.string().max(200).optional() }).strict().safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Invalid status", issues: body.error.issues });

    const { to, note } = body.data;
    if (!canMove(order.status, to, order.pausedAt)) {
      return res.status(409).json({ error: `Cannot move from ${order.status} to ${to}` });
    }
    const updated = await store.changeStatus(order.code, order.status, to, note);
    // Someone else moved this order a moment ago.
    if (!updated) return res.status(409).json({ error: "This order was just changed. Refresh and try again." });
    res.json({ ...updated, whatsappUrl: statusMessageLink(updated, webOrigin) });
  });

  return router;
}
