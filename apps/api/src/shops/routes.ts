import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { Phone } from "../orders/phone.js";
import { toInternational } from "../orders/whatsapp.js";
import type { PriceStore } from "../prices/store.js";
import { hashPassword } from "./password.js";
import { starterItems } from "./starter-items.js";
import { MAIN_SHOP, type Shop, type ShopStore } from "./store.js";

const NewShopInput = z.strictObject({
  name: z.string().trim().min(3, "The shop name is too short").max(40, "The shop name is too long"),
  tagline: z.string().trim().max(120, "The line about your shop is too long").default(""),
  city: z.string().trim().min(2, "Write your city").max(60),
  whatsapp: Phone,
  email: z.email("Write a real email address").max(120).toLowerCase(),
  password: z.string().min(8, "The password needs 8 letters or numbers").max(100),
});

/** Makes the address from the name: "Al-Noor Frames" becomes "al-noor-frames". */
const makeSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** What customers may see. The owner's email and password hash are never sent. */
const publicShop = ({ slug, name, tagline, city, whatsapp, active }: Shop) => ({ slug, name, tagline, city, whatsapp, active });

type Options = {
  shops: ShopStore;
  /** The stores of one shop, to fill a new shop with its first materials. */
  pricesOf: (slug: string) => PriceStore;
  /** The router that answers for one shop. */
  routerOf: (shop: Shop) => RequestHandler;
  mainAdminOnly: RequestHandler;
};

/**
 *   POST  /shops               open a shop
 *   GET   /shops/:slug         its name and city
 *   ALL   /shops/:slug/...     everything inside that shop
 *   GET   /admin/shops         all shops, for the owner of FrameQuote
 *   PATCH /admin/shops/:slug   pause a shop, or open it again
 */
export function shopsRouter({ shops, pricesOf, routerOf, mainAdminOnly }: Options) {
  const router = Router();

  // Stops one person from opening hundreds of shops.
  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    skipFailedRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many new shops. Please try again in one hour." },
  });

  router.post("/shops", limiter, async (req, res) => {
    const body = NewShopInput.safeParse(req.body);
    if (!body.success) {
      const issue = body.error.issues[0];
      return res.status(400).json({ error: issue.path[0] === "whatsapp" ? "Write the WhatsApp number like 03XX-XXXXXXX" : issue.message });
    }
    const { name, tagline, city, whatsapp, email, password } = body.data;

    const slug = makeSlug(name);
    if (slug.length < 3) return res.status(400).json({ error: "The shop name needs at least 3 English letters or numbers" });
    const created = await shops.create({
      slug,
      name,
      tagline,
      city,
      whatsapp: toInternational(whatsapp),
      ownerEmail: email,
      passwordHash: await hashPassword(password),
    });
    if (!created) return res.status(409).json({ error: "There is already a shop with this name" });

    try {
      const prices = pricesOf(slug);
      await Promise.all(starterItems.map((item) => prices.add(item)));
    } catch (error) {
      await shops.remove(slug); // no half-made shops: the owner can simply try again
      throw error;
    }
    res.status(201).json(publicShop((await shops.find(slug))!));
  });

  router.get("/shops/:slug", async (req, res) => {
    const shop = await shops.find(req.params.slug);
    if (!shop) return res.status(404).json({ error: "Shop not found" });
    res.json(publicShop(shop));
  });

  router.use("/shops/:slug", async (req, res, next) => {
    const shop = await shops.find(req.params.slug);
    if (!shop) return res.status(404).json({ error: "Shop not found" });
    if (!shop.active) return res.status(403).json({ error: "This shop is closed" });
    routerOf(shop)(req, res, next);
  });

  router.get("/admin/shops", mainAdminOnly, async (_req, res) => {
    const list = await shops.list();
    res.json(list.map((shop) => ({ ...publicShop(shop), ownerEmail: shop.ownerEmail, createdAt: shop.createdAt })));
  });

  router.patch("/admin/shops/:slug", mainAdminOnly, async (req, res) => {
    const body = z.strictObject({ active: z.boolean() }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Nothing to change" });
    const slug = req.params.slug as string;
    if (slug === MAIN_SHOP || !(await shops.setActive(slug, body.data.active))) return res.status(404).json({ error: "Shop not found" });
    res.json({ slug, active: body.data.active });
  });

  return router;
}
