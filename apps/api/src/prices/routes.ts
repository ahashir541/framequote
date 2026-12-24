import { Router, type RequestHandler, type Response } from "express";
import { z } from "zod";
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
const Description = z.string().trim().max(300, "The description is too long");
const Code = z.string().trim().max(30, "The code is too long");
const WIDTH_MESSAGE = "The width must be 5 to 150 mm";
const DEPTH_MESSAGE = "The depth must be 5 to 100 mm";

/** What describes each kind of item. The same fields are used to add an item and to correct it later. */
const DETAILS = {
  frame: {
    name: Name,
    code: Code,
    hex: Hex,
    faceWidthMm: z.number().int().min(5, WIDTH_MESSAGE).max(150, WIDTH_MESSAGE),
    depthMm: z.number().int().min(5, DEPTH_MESSAGE).max(100, DEPTH_MESSAGE),
    material: z.enum(MATERIALS),
    colour: z.enum(COLOURS),
    style: z.enum(STYLES),
    finish: z.string().trim().min(2, "Write the finish, for example Matte black").max(60),
    description: Description,
  },
  mat: { name: Name, hex: Hex },
  glass: { name: Name, description: Description },
  hanging: { name: Name },
  picture: { name: Name },
};

const NewItem = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("frame"),
    ...DETAILS.frame,
    code: Code.default(""),
    description: Description.default(""),
    pricePaisa: Paisa,
    photo: PhotoInput.optional(),
    strip: PhotoInput.optional(),
    drawing: PhotoInput.optional(),
  }),
  z.strictObject({ kind: z.literal("mat"), ...DETAILS.mat, pricePaisa: Paisa, photo: PhotoInput.optional() }),
  z.strictObject({ kind: z.literal("glass"), ...DETAILS.glass, description: Description.default(""), pricePaisa: Paisa }),
  z.strictObject({ kind: z.literal("hanging"), ...DETAILS.hanging, pricePaisa: Paisa }),
  z.strictObject({ kind: z.literal("picture"), ...DETAILS.picture, photo: PhotoInput }),
]);

// Any of the fields can be changed, one or many at a time.
const changesTo = <T extends z.ZodRawShape>(details: T) =>
  z.strictObject({ ...details, pricePaisa: Paisa, active: z.boolean(), photo: PhotoInput, strip: PhotoInput.nullable(), drawing: PhotoInput }).partial();
const CHANGES = {
  frame: changesTo(DETAILS.frame),
  mat: changesTo(DETAILS.mat),
  glass: changesTo(DETAILS.glass),
  hanging: changesTo(DETAILS.hanging),
  picture: changesTo(DETAILS.picture),
};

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

/** True if an item already has this name, or had it when it was added. */
const isTaken = (items: Item[], kind: Item["kind"], name: string) => {
  const sku = makeSku(kind, name);
  return sku === "glz-none" || items.some((item) => item.sku === sku || (item.kind === kind && makeSku(kind, item.name) === sku));
};
const NAME_TAKEN = "There is already an item with this name";

/** True if another frame has this code. Two frames with one code would mix up the shop. */
const isCodeTaken = (items: Item[], code?: string) => !!code && items.some((item) => item.code?.toLowerCase() === code.toLowerCase());
const CODE_TAKEN = "There is already a frame with this code";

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
    ...frames.map(({ id, name, active, pricePerFtPaisa, photoUrl, stripUrl, drawingUrl, code, swatch, description, style, material, colour, finish, faceWidthMm, depthMm }) => ({
      kind: "frame" as const,
      sku: id,
      name,
      active,
      pricePaisa: pricePerFtPaisa,
      photoUrl,
      stripUrl,
      drawingUrl,
      code,
      hex: swatch.base,
      description,
      style,
      material,
      colour,
      finish,
      faceWidthMm,
      depthMm,
    })),
    ...mats.map((r) => ({ kind: "mat" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.pricePerSqftPaisa, photoUrl: r.photoUrl, hex: r.hex })),
    ...glass
      .filter((r) => r.id !== "glz-none")
      .map((r) => ({ kind: "glass" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.pricePerSqftPaisa, description: r.description })),
    ...hanging.map((r) => ({ kind: "hanging" as const, sku: r.id, name: r.name, active: r.active, pricePaisa: r.feePaisa })),
    ...pictures.map((r) => ({ kind: "picture" as const, sku: r.id, name: r.name, active: r.active, photoUrl: r.photoUrl })),
  ];
}

export function pricesRouter(catalog: CatalogSource, store: PriceStore, adminOnly: RequestHandler) {
  const router = Router();

  router.get("/admin/items", adminOnly, async (_req, res) => {
    res.json(await listItems(catalog));
  });

  router.post("/admin/items", adminOnly, async (req, res) => {
    const body = NewItem.safeParse(req.body);
    if (!body.success) return sendInvalid(res, body.error);

    const { photo, strip, drawing, ...details } = { photo: undefined, strip: undefined, drawing: undefined, ...body.data };
    const sku = makeSku(details.kind, details.name);
    const items = await listItems(catalog);
    if (isTaken(items, details.kind, details.name)) return res.status(409).json({ error: NAME_TAKEN });
    if (details.kind === "frame" && isCodeTaken(items, details.code)) return res.status(409).json({ error: CODE_TAKEN });

    const item: Item = {
      ...details,
      sku,
      active: true,
      photoUrl: photo && (await store.savePhoto(sku, photo)),
      stripUrl: strip && (await store.savePhoto(sku, strip)),
      drawingUrl: drawing && (await store.savePhoto(sku, drawing)),
    };
    if (!(await store.add(item))) return res.status(409).json({ error: NAME_TAKEN });
    res.status(201).json(item);
  });

  router.patch("/admin/items/:sku", adminOnly, async (req, res) => {
    const items = await listItems(catalog);
    const item = items.find((i) => i.sku === req.params.sku);
    if (!item) return res.status(404).json({ error: "Item not found" });

    const body = CHANGES[item.kind].safeParse(req.body);
    if (!body.success) return sendInvalid(res, body.error);
    const { photo, strip, drawing, ...fields } = body.data;
    const { name, pricePaisa, active } = fields;
    if (Object.keys(body.data).length === 0) return res.status(400).json({ error: "Nothing to change" });
    if (pricePaisa !== undefined && item.kind === "picture") return res.status(400).json({ error: "Pictures have no price" });
    if (photo && !HAS_PHOTO.includes(item.kind)) return res.status(400).json({ error: "This item has no photo" });
    if (strip !== undefined && item.kind !== "frame") return res.status(400).json({ error: "Only frames have a strip of wood" });
    if (drawing && item.kind !== "frame") return res.status(400).json({ error: "Only frames have a size drawing" });
    // The SKU never changes, because old orders use it. Only the name that people see does.
    const others = items.filter((i) => i !== item);
    if (name !== undefined && name !== item.name && isTaken(others, item.kind, name)) return res.status(409).json({ error: NAME_TAKEN });
    if (isCodeTaken(others, "code" in fields ? (fields.code as string) : undefined)) return res.status(409).json({ error: CODE_TAKEN });
    // The studio cannot work without a frame.
    const isLastFrame = item.kind === "frame" && item.active && items.filter((i) => i.kind === "frame" && i.active).length === 1;
    if (active === false && isLastFrame) return res.status(400).json({ error: "Keep at least one frame on sale" });

    const changes = {
      ...fields,
      ...(photo && { photoUrl: await store.savePhoto(item.sku, photo) }),
      ...(drawing && { drawingUrl: await store.savePhoto(item.sku, drawing) }),
      // null takes the strip away, and the preview goes back to the plain colour.
      ...(strip !== undefined && { stripUrl: strip && (await store.savePhoto(item.sku, strip)) }),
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

  // Checkout only asks if bank transfer is possible. The details come with the order.
  router.get("/payment", async (_req, res) => {
    res.json({ bankTransfer: (await store.bankDetails()) !== "" });
  });

  router.get("/admin/bank-details", adminOnly, async (_req, res) => {
    res.json({ bankDetails: await store.bankDetails() });
  });

  router.put("/admin/bank-details", adminOnly, async (req, res) => {
    const body = z.strictObject({ bankDetails: z.string().trim().max(300, "The bank details are too long") }).safeParse(req.body);
    if (!body.success) return sendInvalid(res, body.error);
    await store.saveBankDetails(body.data.bankDetails);
    res.json(body.data);
  });

  return router;
}
