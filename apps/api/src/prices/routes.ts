import { Router } from "express";
import { z } from "zod";
import { adminOnly } from "../admin-only.js";
import type { CatalogSource } from "../catalog/source.js";
import { PRICE_KINDS, type PriceKind, type PriceStore } from "./store.js";

export type PriceRow = { kind: PriceKind; sku: string; name: string; unit: string; pricePaisa: number };

// Whole rupees from Rs 1 to Rs 100,000, so a typing mistake cannot make a frame free.
const NewPrice = z.object({ pricePaisa: z.number().int().min(100).max(10_000_000).multipleOf(100) }).strict();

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

  return router;
}
