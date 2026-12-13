import { Router } from "express";
import { z } from "zod";
import { adminOnly } from "../admin-only.js";
import type { CatalogSource } from "../catalog/source.js";
import { PRICE_KINDS, type PriceKind, type PriceStore } from "./store.js";

export type PriceRow = { kind: PriceKind; sku: string; name: string; unit: string; pricePaisa: number };

// Whole rupees from Rs 1 to Rs 100,000, so a typing mistake cannot make a frame free.
const Paisa = z.number().int().min(100).max(10_000_000).multipleOf(100);
const NewPrice = z.object({ pricePaisa: Paisa }).strict();

const NewCharges = z
  .object({
    minPricePaisa: Paisa,
    labour: z.array(z.object({ maxUi: z.number(), paisa: Paisa }).strict()),
    discounts: z.array(z.object({ minQty: z.number(), discountPct: z.number().int().min(0).max(50) }).strict()),
  })
  .strict();

/** Everything on sale that has a price. "No glazing" is left out: it always costs nothing. */
async function listPrices(catalog: CatalogSource): Promise<PriceRow[]> {
  const [frames, mats, glass, hanging] = await Promise.all([
    catalog.listProducts(),
    catalog.listMats(),
    catalog.listGlazing(),
    catalog.listHardware(),
  ]);
  const onSale = <T extends { active: boolean }>(rows: T[]) => rows.filter((row) => row.active);
  return [
    ...onSale(frames).map((r) => ({ kind: "frame" as const, sku: r.id, name: r.name, unit: "per foot", pricePaisa: r.pricePerFtPaisa })),
    ...onSale(mats).map((r) => ({ kind: "mat" as const, sku: r.id, name: r.name, unit: "per sq ft", pricePaisa: r.pricePerSqftPaisa })),
    ...onSale(glass)
      .filter((r) => r.id !== "glz-none")
      .map((r) => ({ kind: "glass" as const, sku: r.id, name: r.name, unit: "per sq ft", pricePaisa: r.pricePerSqftPaisa })),
    ...onSale(hanging).map((r) => ({ kind: "hanging" as const, sku: r.id, name: r.name, unit: "per frame", pricePaisa: r.feePaisa })),
  ];
}

export function pricesRouter(catalog: CatalogSource, store: PriceStore) {
  const router = Router();

  router.get("/admin/prices", adminOnly, async (_req, res) => {
    res.json(await listPrices(catalog));
  });

  router.patch("/admin/prices/:kind/:sku", adminOnly, async (req, res) => {
    const kind = z.enum(PRICE_KINDS).safeParse(req.params.kind);
    const row = kind.success && (await listPrices(catalog)).find((r) => r.kind === kind.data && r.sku === req.params.sku);
    if (!row) return res.status(404).json({ error: "Item not found" });

    const body = NewPrice.safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "The price must be a whole number from Rs 1 to Rs 100,000" });

    const { pricePaisa } = body.data;
    if (!(await store.set(row.kind, row.sku, pricePaisa))) return res.status(404).json({ error: "Item not found" });
    res.json({ ...row, pricePaisa });
  });

  router.get("/admin/charges", adminOnly, async (_req, res) => {
    res.json(await store.charges());
  });

  router.put("/admin/charges", adminOnly, async (req, res) => {
    const body = NewCharges.safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Use whole rupees from Rs 1 to Rs 100,000, and discounts from 0 to 50%" });

    // The amounts can change, but not the sizes and quantities they belong to.
    const now = await store.charges();
    const { labour, discounts } = body.data;
    const sameSizes = labour.length === now.labour.length && labour.every((b, i) => b.maxUi === now.labour[i].maxUi);
    const sameQuantities = discounts.length === now.discounts.length && discounts.every((d, i) => d.minQty === now.discounts[i].minQty);
    if (!sameSizes || !sameQuantities) return res.status(400).json({ error: "The sizes or quantities do not match. Refresh and try again." });
    if (discounts.some((d, i) => i > 0 && d.discountPct < discounts[i - 1].discountPct)) {
      return res.status(400).json({ error: "A bigger order cannot have a smaller discount" });
    }

    await store.saveCharges(body.data);
    res.json(await store.charges());
  });

  return router;
}
