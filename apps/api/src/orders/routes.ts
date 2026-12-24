import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { PricingError, price } from "@framequote/pricing";
import { QuoteRequest } from "../routes/pricing.js";
import type { ShopParts } from "../shops/shop-router.js";
import { Phone } from "./phone.js";
import { PictureId } from "./pictures.js";
import { canMove } from "./stages.js";
import { newGiftToken, type Order, type OrderItem } from "./store.js";
import { statusMessageLink } from "./whatsapp.js";

const Picture = z.strictObject({ title: z.string().trim().min(1).max(120), uploadId: PictureId.optional() });

const CreateOrder = z
  .object({
    customer: z.object({
      name: z.string().trim().min(2).max(80),
      phone: Phone,
      address: z.string().trim().min(5).max(300),
      city: z.string().trim().min(2).max(60),
    }),
    notes: z.string().trim().max(300).optional(), // for the shop, for example "Please call before delivery"
    payment: z.enum(["cod", "bank_transfer"]),
    items: z.array(QuoteRequest.extend({ label: z.string().max(120), picture: Picture.optional() })).min(1).max(20),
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

export function ordersRouter({ name, webUrl, loadPricing, orders: store, pictures, prices, adminOnly }: ShopParts) {
  const router = Router();
  const shop = { name, webUrl };

  // Stops one person from filling a shop with fake orders. Only orders that were saved count.
  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    skipFailedRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many orders. Please try again in one hour, or contact the shop." },
  });

  // Every price is recalculated here from the database; the client never sends a price.
  router.post("/orders", limiter, async (req, res, next) => {
    const parsed = CreateOrder.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid order", issues: parsed.error.issues });
    const { customer, notes, payment, items, gift, expectedTotalPaisa } = parsed.data;

    try {
      const bankDetails = payment === "bank_transfer" ? await prices.bankDetails() : undefined;
      if (bankDetails === "") return res.status(400).json({ error: "This shop does not take bank transfers. Please choose cash on delivery." });

      for (const { label, picture } of items) {
        if (picture?.uploadId && !(await pictures.exists(picture.uploadId))) {
          return res.status(400).json({ error: `We do not have your picture for "${label}". Please remove it and add it to your cart again.` });
        }
      }

      const priced: OrderItem[] = [];
      for (const { label, picture, ...request } of items) {
        const data = await loadPricing(request);
        if (!data) return res.status(404).json({ error: `Material not found for "${label}"` });
        const breakdown = price(request, data.materials, data.rules, { role: "customer", tiers: data.tiers });
        priced.push({ label, request, breakdown, priceRuleId: data.rules.id, picture });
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
        notes,
        payment,
        items: priced,
        totalPaisa,
        gift: gift && { ...gift, token: newGiftToken() },
      });
      res.status(201).json({ ...publicView(order), giftToken: order.gift?.token, bankDetails });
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

  router.get("/admin/orders", adminOnly, async (_req, res) => {
    const orders = await store.list();
    res.json(orders.map((o) => ({ ...o, gift: o.gift && { ...o.gift, photo: undefined }, whatsappUrl: statusMessageLink(o, shop) })));
  });

  // A link to download the picture of one line of an order. Lines are counted from 0.
  router.get("/admin/orders/:code/pictures/:line", adminOnly, async (req, res) => {
    const order = await store.get(req.params.code as string);
    const line = Number(req.params.line);
    const id = order?.items[line]?.picture?.uploadId;
    if (!order || !id) return res.status(404).json({ error: "Picture not found" });
    const fileName = `${order.code}-${line + 1}.${id.split(".")[1]}`;
    res.json({ url: await pictures.downloadUrl(id, fileName), fileName });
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
    res.json({ ...updated, whatsappUrl: statusMessageLink(updated, shop) });
  });

  return router;
}
