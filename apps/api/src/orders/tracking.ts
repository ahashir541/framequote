import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { Phone } from "./phone.js";
import type { Order, OrderStore } from "./store.js";

const TrackRequest = z
  .object({
    code: z.string().trim().min(4).max(12),
    phone: Phone,
  })
  .strict();

/**
 * What a customer sees when tracking. We pick each field by hand, so the name,
 * address, phone, price and admin notes can never be sent by accident.
 */
function trackingView(order: Order) {
  return {
    code: order.code,
    status: order.status,
    timeline: order.history.map(({ to, at }) => ({ stage: to, at })),
    items: order.items.map((item) => ({ label: item.label, qty: item.breakdown.qty })),
  };
}

export function trackingRouter(store: OrderStore) {
  const router = Router();

  // Order codes are easy to guess (FQ-1001, FQ-1002...), so stop people trying many phone numbers.
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    // Only a wrong code or phone (404) counts as a failure.
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 404,
    standardHeaders: true, // sends Retry-After and RateLimit headers
    legacyHeaders: false,
    message: { error: "Too many wrong attempts. Please try again in 15 minutes." },
  });

  // POST, not GET, so the phone number is never saved in browser history or server logs.
  router.post("/track", limiter, async (req, res) => {
    const parsed = TrackRequest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
      return;
    }

    const { code, phone } = parsed.data;
    const order = await store.get(code);
    // Same answer for a wrong code and a wrong phone, so nobody learns which codes exist.
    if (!order || order.phone !== phone) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json(trackingView(order));
  });

  return router;
}
