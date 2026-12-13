import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { createCatalogRouter } from "./catalog/routes.js";
import { type LoadPricingData, loadFromCatalog, loadFromSupabase } from "./pricing-data.js";
import { ordersRouter } from "./orders/routes.js";
import { MemoryOrderStore } from "./orders/memory-store.js";
import type { OrderStore } from "./orders/store.js";
import { SupabaseOrderStore, supabaseCaller } from "./orders/supabase-store.js";
import { trackingRouter } from "./orders/tracking.js";
import { pricingRouter } from "./routes/pricing.js";
import { pricesRouter } from "./prices/routes.js";
import { withSavedItems } from "./prices/items.js";
import { MemoryPriceStore, SupabasePriceStore, type PriceStore } from "./prices/store.js";
import { seedCatalogSource, type CatalogSource } from "./catalog/source.js";

type AppOptions = {
  /** Where catalog data comes from. Tests pass a fake; by default the stub seed data. */
  catalogSource?: CatalogSource;
  /** Loads materials and rules for a quote. */
  loadPricing?: LoadPricingData;
  /** Where orders are kept. Tests pass a fresh one. */
  orders?: OrderStore;
  /** Where the prices, materials and photos set by the admin are kept. */
  prices?: PriceStore;
};

/** Saves the admin's changes in Supabase when it is set up in .env, otherwise in memory. */
function defaultPriceStore(): PriceStore {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL) return new MemoryPriceStore();
  if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL is set but SUPABASE_SERVICE_ROLE_KEY is missing");
  return new SupabasePriceStore(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
}

/** Saves orders in Supabase when it is set up in .env, otherwise in memory (or in ORDERS_FILE). */
function defaultOrderStore(): OrderStore {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ORDERS_FILE } = process.env;
  if (!SUPABASE_URL) return new MemoryOrderStore(ORDERS_FILE);
  if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL is set but SUPABASE_SERVICE_ROLE_KEY is missing");
  return new SupabaseOrderStore(supabaseCaller(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY));
}

// Builds the Express app without starting it, so tests can call it directly.
export function createApp({ catalogSource = seedCatalogSource, prices = defaultPriceStore(), orders = defaultOrderStore(), ...options }: AppOptions = {}) {
  const app = express();
  const catalog = withSavedItems(catalogSource, prices);
  const loadPricing = options.loadPricing ?? (process.env.SUPABASE_URL ? loadFromSupabase : loadFromCatalog(catalog, () => prices.charges()));

  // Behind a host's proxy every visitor seems to have the proxy's IP address, which would break the
  // tracking limit. TRUST_PROXY is how many proxies are in front of us (0 = none, for local use).
  app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));

  app.use(helmet());
  app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/v1", createCatalogRouter(catalog));
  app.use("/api/v1/pricing", pricingRouter(loadPricing));
  app.use("/api/v1", ordersRouter(loadPricing, orders, process.env.WEB_ORIGIN ?? "http://localhost:3000"));

  app.use("/api/v1", trackingRouter(orders));
  app.use("/api/v1", pricesRouter(catalog, prices));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Any error thrown in a route ends here: log it, and never send details to the browser.
  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    // express.json() sets these types when the request itself is wrong, so it is not a server error.
    if (error.type === "entity.parse.failed") {
      res.status(400).json({ error: "Request body is not valid JSON" });
      return;
    }
    if (error.type === "entity.too.large") {
      res.status(413).json({ error: "Request body is too large" });
      return;
    }

    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  };
  app.use(onError);

  return app;
}
