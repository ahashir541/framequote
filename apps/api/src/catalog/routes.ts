import type { ProductListResponse, StudioMaterialsResponse } from "@framequote/types";
import { Router, type Response } from "express";
import { z } from "zod";
import { COLOURS, MATERIALS, queryProducts, SORTS, STYLES, toPublicProduct } from "./query.js";
import { STANDARD_SIZES } from "./seed-data.js";
import type { CatalogSource } from "./source.js";

/*
  Public catalog routes (no login needed):
    GET /catalog/products          list with filters, sort and pages
    GET /catalog/products/:slug    one product
    GET /studio/materials          mouldings, mats, glazing and hardware for the studio
*/

// Zod checks the query string. strictObject means an unknown key (for example
// ?price=1) is an error, not silently ignored. z.coerce turns "2" into 2.
const listQuerySchema = z.strictObject({
  style: z.enum(STYLES).optional(),
  material: z.enum(MATERIALS).optional(),
  colour: z.enum(COLOURS).optional(),
  size: z.string().regex(/^\d{1,2}x\d{1,2}$/, "Size looks like 12x16").optional(),
  sort: z.enum(SORTS).default("featured"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

const slugSchema = z.string().regex(/^[a-z0-9-]{1,80}$/, "Slugs use lowercase letters, numbers and dashes");

/** Sends a 400 with one simple message per wrong field. */
function sendValidationError(res: Response, error: z.ZodError) {
  res.status(400).json({
    error: "Invalid request",
    issues: error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
  });
}

export function createCatalogRouter(source: CatalogSource): Router {
  const router = Router();

  router.get("/catalog/products", async (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendValidationError(res, parsed.error);

    const result = queryProducts(await source.listProducts(), parsed.data);
    const body: ProductListResponse = {
      ...result,
      filterOptions: {
        styles: [...STYLES],
        materials: [...MATERIALS],
        colours: [...COLOURS],
        sizes: STANDARD_SIZES.map((size) => ({ id: size.id, label: size.label })),
      },
    };
    res.json(body);
  });

  router.get("/catalog/products/:slug", async (req, res) => {
    const parsed = slugSchema.safeParse(req.params.slug);
    if (!parsed.success) return sendValidationError(res, parsed.error);

    const row = (await source.listProducts()).find((product) => product.slug === parsed.data && product.active);
    if (!row) return res.status(404).json({ error: "Product not found" });
    res.json(toPublicProduct(row));
  });

  router.get("/studio/materials", async (_req, res) => {
    const [products, mats, glazing, hardware, pictures] = await Promise.all([
      source.listProducts(),
      source.listMats(),
      source.listGlazing(),
      source.listHardware(),
      source.listPictures?.() ?? [],
    ]);

    // Only active rows, and only the fields the studio needs.
    const body: StudioMaterialsResponse = {
      mouldings: products
        .filter((product) => product.active)
        .map(({ id, name, code, description, colour, material, finish, faceWidthMm, depthMm, pricePerFtPaisa, swatch, photoUrl, stripUrl, drawingUrl }) => ({
          id,
          name,
          code,
          description,
          colour,
          material,
          finish,
          faceWidthMm,
          depthMm,
          pricePerFtPaisa,
          swatch,
          photoUrl,
          stripUrl,
          drawingUrl,
        })),
      mats: mats.filter((mat) => mat.active).map(({ id, name, hex, pricePerSqftPaisa, photoUrl }) => ({ id, name, hex, pricePerSqftPaisa, photoUrl })),
      glazing: glazing
        .filter((item) => item.active)
        .map(({ id, name, description, pricePerSqftPaisa }) => ({ id, name, description, pricePerSqftPaisa })),
      hardware: hardware.filter((item) => item.active).map(({ id, name, feePaisa }) => ({ id, name, feePaisa })),
      pictures: pictures.filter((picture) => picture.active).map(({ id, name, photoUrl }) => ({ id, name, photoUrl })),
    };
    res.json(body);
  });

  return router;
}
