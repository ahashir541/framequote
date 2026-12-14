import { Router, type Response } from "express";
import { z } from "zod";
import { adminOnly } from "../admin-only.js";
import { COLOURS, MATERIALS, STYLES } from "../catalog/query.js";
import type { CatalogSource } from "../catalog/source.js";
import type { Item } from "./items.js";
import { PhotoInput } from "./photo.js";
import type { PriceStore } from "./store.js";

// Whole rupees from Rs 1 to Rs 100,000, so a typing mistake cannot make a frame free.
const PRICE_MESSAGE = "The price must be a whole number from Rs 1 to Rs 100,000";
const Paisa = z.number(PRICE_MESSAGE).int(PRICE_MESSAGE).min(100, PRICE_MESSAGE).max(10_000_000, PRICE_MESSAGE).multipleOf(100, PRICE_MESSAGE);

const Name = z
  .string()
  .trim()
  .min(2, "The name is too short")
  .max(40, "The name is too long")
  .regex(/[a-z0-9]/i, "The name needs English letters or numbers");
const Hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a colour").toLowerCase();
const Description = z.string().trim().max(300, "The description is too long").default("");

const NewItem = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("frame"),
    name: Name,
    pricePaisa: Paisa,
    hex: Hex,
    faceWidthMm: z.number().int().min(5, "The width must be 5 to 150 mm").max(150, "The width must be 5 to 150 mm"),
    depthMm: z.number().int().min(5, "The depth must be 5 to 100 mm").max(100, "The depth must be 5 to 100 mm"),
    material: z.enum(MATERIALS),
    colour: z.enum(COLOURS),
    style: z.enum(STYLES),
    finish: z.string().trim().min(2, "Write the finish, for example Matte black").max(60),
    description: Description,
    photo: PhotoInput.optional(),
  }),
  z.strictObject({ kind: z.literal("mat"), name: Name, pricePaisa: Paisa, hex: Hex, photo: PhotoInput.optional() }),
  z.strictObject({ kind: z.literal("glass"), name: Name, pricePaisa: Paisa, description: Description }),
  z.strictObject({ kind: z.literal("hanging"), name: Name, pricePaisa: Paisa }),
  z.strictObject({ kind: z.literal("picture"), name: Name, photo: PhotoInput }),
]);

const Changes = z.strictObject({ pricePaisa: Paisa.optional(), active: z.boolean().optional(), photo: PhotoInput.optional() });

const NewCharges = z.strictObject({
  minPricePaisa: Paisa,
  labour: z.array(z.strictObject({ maxUi: z.number(), paisa: Paisa })),
  discounts: z.array(z.strictObject({ minQty: z.number(), discountPct: z.number().int().min(0).max(50) })),
});

const SKU_START = { frame: "mld", mat: "mat", glass: "glz", hanging: "hw", picture: "art" } as const;
const HAS_PHOTO = ["frame", "mat", "picture"];

/** Makes the SKU from the name: a frame called "Royal Oak" becomes "mld-royal-oak". */
const makeSku = (kind: Item["kind"], name: string) =>
  `${SKU_START[kind]}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

const sendInvalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: error.issues[0].message });

/** Everything the admin can manage, hidden items too. "No glazing" is left out: it always costs nothing. */
async function listItems(catalog: CatalogSource): Promise<Item[]> {
  const [frames, mats, glass, hanging, pictures] = await Promise.all([
    catalog.listProducts(),
    catalog.listMats(),
    catalog.listGlazing(),
    catalog.listHardware(),
    catalog.listPictures?.() ?? [],
  ]);
  return [
    ...frames.map((r) => ({ kind: "frame" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.pricePerFtPaisa, photoUrl: r.photoUrl, hex: r.swatch.base })),
    ...mats.map((r) => ({ kind: "mat" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.pricePerSqftPaisa, photoUrl: r.photoUrl, hex: r.hex })),
    ...glass
      .filter((r) => r.id !== "glz-none")
      .map((r) => ({ kind: "glass" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.pricePerSqftPaisa })),
    ...hanging.map((r) => ({ kind: "hanging" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.feePaisa })),
    ...pictures.map((r) => ({ kind: "picture" as const, sku: r.id, name: r.name, active: r.active, photoUrl: r.photoUrl })),
  ];
}

export function pricesRouter(catalog: CatalogSource, store: PriceStore) {
  const router = Router();

  router.get("/admin/items", adminOnly, async (_req, res) => {
    res.json(await listItems(catalog));
  });

  router.post("/admin/items", adminOnly, async (req, res) => {
    const body = NewItem.safeParse(req.body);
    if (!body.success) return sendInvalid(res, body.error);

    const { photo, ...details } = { photo: undefined, ...body.data };
    const sku = makeSku(details.kind, details.name);
    const taken = () => res.status(409).json({ error: "There is already an item with this name" });
    if (sku === "glz-none" || (await listItems(catalog)).some((item) => item.sku === sku)) return taken();

    const item: Item = { ...details, sku, active: true, photoUrl: photo && (await store.savePhoto(sku, photo)) };
    if (!(await store.add(item))) return taken();
    res.status(201).json(item);
  });

  router.patch("/admin/items/:sku", adminOnly, async (req, res) => {
    const items = await listItems(catalog);
    const item = items.find((i) => i.sku === req.params.sku);
    if (!item) return res.status(404).json({ error: "Item not found" });

    const body = Changes.safeParse(req.body);
    if (!body.success) return sendInvalid(res, body.error);
    const { pricePaisa, active, photo } = body.data;
    if (pricePaisa === undefined && active === undefined && !photo) return res.status(400).json({ error: "Nothing to change" });
    if (pricePaisa !== undefined && item.kind === "picture") return res.status(400).json({ error: "Pictures have no price" });
    if (photo && !HAS_PHOTO.includes(item.kind)) return res.status(400).json({ error: "This item has no photo" });
    // The studio cannot work without a frame.
    const isLastFrame = item.kind === "frame" && item.active && items.filter((i) => i.kind === "frame" && i.active).length === 1;
    if (active === false && isLastFrame) return res.status(400).json({ error: "Keep at least one frame on sale" });

    const changes = {
      ...(pricePaisa !== undefined && { pricePaisa }),
      ...(active !== undefined && { active }),
      ...(photo && { photoUrl: await store.savePhoto(item.sku, photo) }),
    };
    if (!(await store.change(item.kind, item.sku, changes))) return res.status(404).json({ error: "Item not found" });
    res.json({ ...item, ...changes });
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
