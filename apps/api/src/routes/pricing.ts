import { Router } from "express";
import { z } from "zod";
import { PricingError, price } from "@framequote/pricing";
import type { LoadPricingData } from "../pricing-data.js";
import { createQuoteToken } from "../quote-token.js";

// 4 to 60 inches, in millimetres (the studio shows the same limits).
const Side = z.number().min(101).max(1524);

// Strict: any extra field (like "price") is rejected with 400.
export const QuoteRequest = z
  .object({
    mouldingSku: z.string().min(1),
    matSku: z.string().min(1).optional(),
    glazingSku: z.string().min(1).optional(),
    hardwareSku: z.string().min(1).optional(),
    widthMm: Side,
    heightMm: Side,
    matBorderMm: z.number().min(0).max(200).default(0),
    matLayers: z.number().int().min(0).max(2).default(0),
    qty: z.number().int().min(1).max(1000),
  })
  .strict();

export function pricingRouter(load: LoadPricingData) {
  const router = Router();

  router.post("/quote", async (req, res, next) => {
    const parsed = QuoteRequest.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    const q = parsed.data;

    try {
      const data = await load(q);
      if (!data) return res.status(404).json({ error: "Material not found" });

      // Guest buyers get retail pricing; logged-in wholesale pricing comes with auth in H5.
      const breakdown = price(q, data.materials, data.rules, { role: "customer", tiers: data.tiers });
      const { token, expiresAt } = createQuoteToken({ request: q, priceRuleId: data.rules.id, breakdown });
      res.json({ breakdown, quoteToken: token, expiresAt });
    } catch (err) {
      if (err instanceof PricingError) return res.status(400).json({ error: err.message });
      next(err);
    }
  });

  return router;
}
