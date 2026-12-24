import cors from "cors";
import express, { type ErrorRequestHandler, type Router } from "express";
import helmet from "helmet";
import { mainAdmin, ownerOnly } from "./admin-only.js";
import { emptyCatalogSource, seedCatalogSource, type CatalogSource } from "./catalog/source.js";
import { MemoryOrderStore } from "./orders/memory-store.js";
import { MemoryPictureStore, SupabasePictureStore, type PictureStore } from "./orders/pictures.js";
import type { OrderStore } from "./orders/store.js";
import { SupabaseOrderStore, supabaseCaller } from "./orders/supabase-store.js";
import { withSavedItems } from "./prices/items.js";
import { MemoryPriceStore, SupabasePriceStore, type PriceStore } from "./prices/store.js";
import { type LoadPricingData, loadFromCatalog, loadFromSupabase } from "./pricing-data.js";
import { shopsRouter } from "./shops/routes.js";
import { shopRouter } from "./shops/shop-router.js";
import { MAIN_SHOP, MemoryShopStore, SupabaseShopStore, type Shop, type ShopStore } from "./shops/store.js";

type AppOptions = {
  /** Where the main shop's catalog data comes from. Tests pass a fake; by default the stub seed data. */
  catalogSource?: CatalogSource;
  /** Loads materials and rules for a quote. */
  loadPricing?: LoadPricingData;
  /** Where orders are kept. Tests pass a fresh one. */
  orders?: OrderStore;
  /** Where the prices, materials and photos set by the admin are kept. */
  prices?: PriceStore;
  /** The other shops on the website. */
  shops?: ShopStore;
};

/** The database's address and key, or nothing when Supabase is not set up in .env. */
function supabaseLogin(): [url: string, key: string] | undefined {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL) return undefined;
  if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL is set but SUPABASE_SERVICE_ROLE_KEY is missing");
  return [SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY];
}

// Each shop has its own stores. They are in Supabase when it is set up, otherwise in memory.
function priceStore(shop: string): PriceStore {
  const login = supabaseLogin();
  return login ? new SupabasePriceStore(...login, shop) : new MemoryPriceStore();
}

function orderStore(shop: string): OrderStore {
  const login = supabaseLogin();
  if (login) return new SupabaseOrderStore(supabaseCaller(...login), shop);
  // Without a database, ORDERS_FILE keeps the main shop's orders after a restart.
  return new MemoryOrderStore(shop === MAIN_SHOP ? process.env.ORDERS_FILE : undefined);
}

function pictureStore(shop: string): PictureStore {
  const login = supabaseLogin();
  return login ? new SupabasePictureStore(...login, shop) : new MemoryPictureStore();
}

function shopStore(): ShopStore {
  const login = supabaseLogin();
  return login ? new SupabaseShopStore(...login) : new MemoryShopStore();
}

// Builds the Express app without starting it, so tests can call it directly.
export function createApp({
  catalogSource = seedCatalogSource,
  prices = priceStore(MAIN_SHOP),
  orders = orderStore(MAIN_SHOP),
  shops = shopStore(),
  ...options
}: AppOptions = {}) {
  const app = express();
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";

  const catalogAndPricing = (shop: string, source: CatalogSource, store: PriceStore) => {
    const catalog = withSavedItems(source, store);
    const loadPricing = process.env.SUPABASE_URL ? loadFromSupabase(shop) : loadFromCatalog(catalog, () => store.charges());
    return { catalog, loadPricing };
  };

  // The stores and router of each shop are made once, when somebody first visits it.
  const priceStores = new Map<string, PriceStore>();
  const pricesOf = (slug: string) => {
    if (!priceStores.has(slug)) priceStores.set(slug, priceStore(slug));
    return priceStores.get(slug)!;
  };
  const routers = new Map<string, Router>();
  const routerOf = (shop: Shop) => {
    const { slug, name } = shop;
    if (!routers.has(slug)) {
      const store = pricesOf(slug);
      const parts = { ...catalogAndPricing(slug, emptyCatalogSource, store), prices: store, orders: orderStore(slug), pictures: pictureStore(slug) };
      routers.set(slug, shopRouter({ ...parts, name, webUrl: `${webOrigin}/s/${slug}`, adminOnly: ownerOnly(shop) }));
    }
    return routers.get(slug)!;
  };
  const mainAdminOnly = mainAdmin();
  const main = catalogAndPricing(MAIN_SHOP, catalogSource, prices);

  // Behind a host's proxy every visitor seems to have the proxy's IP address, which would break the
  // tracking limit. TRUST_PROXY is how many proxies are in front of us (0 = none, for local use).
  app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));

  app.use(helmet());
  app.use(cors({ origin: webOrigin }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/v1", shopsRouter({ shops, pricesOf, routerOf, mainAdminOnly }));
  // The main shop is at the top level, without /shops/<slug>.
  app.use(
    "/api/v1",
    shopRouter({
      name: "FrameQuote",
      webUrl: webOrigin,
      catalog: main.catalog,
      loadPricing: options.loadPricing ?? main.loadPricing,
      prices,
      orders,
      pictures: pictureStore(MAIN_SHOP),
      adminOnly: mainAdminOnly,
    }),
  );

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
