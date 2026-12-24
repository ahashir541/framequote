import { Router, type RequestHandler } from "express";
import { aiRouter } from "../ai/routes.js";
import { createCatalogRouter } from "../catalog/routes.js";
import type { CatalogSource } from "../catalog/source.js";
import { picturesRouter, type PictureStore } from "../orders/pictures.js";
import { ordersRouter } from "../orders/routes.js";
import type { OrderStore } from "../orders/store.js";
import { trackingRouter } from "../orders/tracking.js";
import type { LoadPricingData } from "../pricing-data.js";
import { pricesRouter } from "../prices/routes.js";
import type { PriceStore } from "../prices/store.js";
import { pricingRouter } from "../routes/pricing.js";

export type ShopParts = {
  /** The name customers see, and the address of the shop's pages. Used in WhatsApp messages. */
  name: string;
  webUrl: string;
  catalog: CatalogSource;
  loadPricing: LoadPricingData;
  prices: PriceStore;
  orders: OrderStore;
  /** The pictures customers send to be framed. */
  pictures: PictureStore;
  /** Lets a request through only with this shop's email and password. */
  adminOnly: RequestHandler;
};

/**
 * Everything one shop can do: catalog, quotes, orders, tracking and admin.
 * Each shop gets its own router with its own stores, so a shop can never reach another shop's data.
 */
export function shopRouter(parts: ShopParts) {
  const { catalog, loadPricing, prices, orders, pictures, adminOnly } = parts;
  const router = Router();
  router.use(createCatalogRouter(catalog));
  router.use("/pricing", pricingRouter(loadPricing));
  router.use(ordersRouter(parts));
  router.use(picturesRouter(pictures));
  router.use(trackingRouter(orders));
  router.use(pricesRouter(catalog, prices, adminOnly));
  router.use(aiRouter(catalog));
  return router;
}
