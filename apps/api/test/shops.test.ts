import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { MemoryOrderStore } from "../src/orders/memory-store.js";
import { SupabaseOrderStore } from "../src/orders/supabase-store.js";
import { MemoryPriceStore, TABLES, toNewRow } from "../src/prices/store.js";
import { isPassword } from "../src/shops/password.js";
import { starterItems } from "../src/shops/starter-items.js";
import { MemoryShopStore } from "../src/shops/store.js";
import { callAs, createTestDatabase } from "./test-database.js";

let app: ReturnType<typeof createApp>;
let shops: MemoryShopStore;
beforeEach(() => {
  vi.stubEnv("ADMIN_KEY", "main-password");
  vi.stubEnv("ADMIN_EMAIL", "");
  vi.stubEnv("QUOTE_TOKEN_SECRET", "test-secret");
  vi.stubEnv("WEB_ORIGIN", "https://example.com");
  shops = new MemoryShopStore();
  app = createApp({ prices: new MemoryPriceStore(), orders: new MemoryOrderStore(), shops });
});
afterEach(() => vi.unstubAllEnvs());

const mainAdmin = { "x-admin-key": "main-password" };
const ali = { "x-admin-email": "Ali@example.com", "x-admin-key": "ali-password" };
const sara = { "x-admin-email": "sara@example.com", "x-admin-key": "sara-password" };
const shopBody = (name: string, login: typeof ali) => ({
  name,
  city: "Lahore",
  whatsapp: "0300-1234567",
  email: login["x-admin-email"],
  password: login["x-admin-key"],
});
const open = (body: object) => request(app).post("/api/v1/shops").send(body);
const inShop = (slug: string, path: string) => `/api/v1/shops/${slug}${path}`;
const materials = async (slug?: string) =>
  (await request(app).get(slug ? inShop(slug, "/studio/materials") : "/api/v1/studio/materials")).body.mouldings.map((m: { id: string }) => m.id);
const order = (mouldingSku = "mld-walnut-classic") => ({
  customer: { name: "Test Buyer", phone: "03000000001", address: "House 1, Test Street", city: "Lahore" },
  payment: "cod",
  items: [{ label: "Frame", mouldingSku, widthMm: 406, heightMm: 508, qty: 1 }],
});
const ROYAL = { kind: "frame", name: "Royal Oak", pricePaisa: 90000, hex: "#8a5a2b", faceWidthMm: 38, depthMm: 20, material: "wood", colour: "natural", style: "classic", finish: "Oiled" };

describe("opening a shop", () => {
  it("makes the address from the name and fills the shop with first materials", async () => {
    const res = await open(shopBody("Ali's Frames", ali));
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ slug: "ali-s-frames", name: "Ali's Frames", tagline: "", city: "Lahore", whatsapp: "923001234567", active: true });
    expect(await materials("ali-s-frames")).toHaveLength(3);
    const quote = await request(app).post(inShop("ali-s-frames", "/pricing/quote")).send(order().items.map(({ label: _, ...item }) => item)[0]);
    expect(quote.status).toBe(200);
  });

  it("saves only a hash of the password", async () => {
    await open(shopBody("Ali Frames", ali));
    const saved = (await shops.find("ali-frames"))!.passwordHash!;
    expect(saved).not.toContain("ali-password");
    expect(await isPassword("ali-password", saved)).toBe(true);
    expect(await isPassword("other", saved)).toBe(false);
    const seen = (await request(app).get("/api/v1/shops/ali-frames")).body;
    expect(JSON.stringify(seen)).not.toMatch(/example\.com|password|hash/i);
  });

  it("refuses a name that is taken, the main shop's name, and wrong details", async () => {
    await open(shopBody("Ali Frames", ali));
    expect((await open(shopBody("ali frames", sara))).status).toBe(409);
    expect((await open(shopBody("FrameQuote", sara))).status).toBe(409);
    expect((await open({ ...shopBody("Sara Frames", sara), password: "short" })).status).toBe(400);
    expect((await open({ ...shopBody("Sara Frames", sara), whatsapp: "12345" })).status).toBe(400);
    expect((await open({ ...shopBody("Sara Frames", sara), active: false })).status).toBe(400);
  });
});

describe("shops stay apart", () => {
  beforeEach(async () => {
    await open(shopBody("Ali Frames", ali));
    await open(shopBody("Sara Frames", sara));
  });

  it("lets an owner into their own shop only", async () => {
    const status = async (path: string, headers: object) => (await request(app).get(path).set(headers)).status;
    expect(await status(inShop("ali-frames", "/admin/orders"), ali)).toBe(200);
    expect(await status(inShop("sara-frames", "/admin/orders"), ali)).toBe(401);
    expect(await status(inShop("ali-frames", "/admin/orders"), mainAdmin)).toBe(401);
    expect(await status("/api/v1/admin/orders", ali)).toBe(401);
    expect(await status("/api/v1/admin/shops", ali)).toBe(401);
    expect(await status(inShop("ali-frames", "/admin/orders"), {})).toBe(401);
  });

  it("stops after 10 wrong passwords", async () => {
    const wrong = { ...ali, "x-admin-key": "wrong" };
    for (let i = 0; i < 10; i++) expect((await request(app).get(inShop("ali-frames", "/admin/orders")).set(wrong)).status).toBe(401);
    expect((await request(app).get(inShop("ali-frames", "/admin/orders")).set(ali)).status).toBe(429);
  });

  it("keeps frames and prices in one shop", async () => {
    expect((await request(app).post(inShop("ali-frames", "/admin/items")).set(ali).send(ROYAL)).status).toBe(201);
    expect((await request(app).post(inShop("sara-frames", "/admin/items")).set(sara).send(ROYAL)).status).toBe(201);
    await request(app).patch(inShop("ali-frames", "/admin/items/mld-walnut-classic")).set(ali).send({ pricePaisa: 99900 });

    expect(await materials("ali-frames")).toContain("mld-royal-oak");
    expect(await materials()).not.toContain("mld-royal-oak");
    const price = async (base: string) => (await request(app).get(`${base}/studio/materials`)).body.mouldings.find((m: { id: string }) => m.id === "mld-walnut-classic").pricePerFtPaisa;
    expect(await price("/api/v1/shops/ali-frames")).toBe(99900);
    expect(await price("/api/v1/shops/sara-frames")).toBe(30000);
    expect(await price("/api/v1")).toBe(30000);
  });

  it("keeps orders in one shop, and uses the shop's name and address in messages", async () => {
    const placed = await request(app).post(inShop("ali-frames", "/orders")).send(order());
    expect(placed.status).toBe(201);
    const list = async (path: string, headers: object) => (await request(app).get(path).set(headers)).body;
    const [mine] = await list(inShop("ali-frames", "/admin/orders"), ali);
    expect(decodeURIComponent(mine.whatsappUrl)).toContain(`Your Ali Frames order ${placed.body.code}`);
    expect(decodeURIComponent(mine.whatsappUrl)).toContain("https://example.com/s/ali-frames/track?code=");
    expect(await list(inShop("sara-frames", "/admin/orders"), sara)).toEqual([]);
    expect(await list("/api/v1/admin/orders", mainAdmin)).toEqual([]);
  });

  it("lets the main admin see and pause shops", async () => {
    const list = (await request(app).get("/api/v1/admin/shops").set(mainAdmin)).body;
    expect(list.map((s: { slug: string }) => s.slug)).toEqual(["sara-frames", "ali-frames"]);
    expect(JSON.stringify(list)).not.toContain("passwordHash");

    const setActive = (active: boolean) => request(app).patch("/api/v1/admin/shops/ali-frames").set(mainAdmin).send({ active });
    expect((await setActive(false)).status).toBe(200);
    expect((await request(app).get(inShop("ali-frames", "/studio/materials"))).status).toBe(403);
    expect((await request(app).get("/api/v1/shops/ali-frames")).body.active).toBe(false);
    expect((await request(app).get(inShop("sara-frames", "/studio/materials"))).status).toBe(200);
    await setActive(true);
    expect((await request(app).get(inShop("ali-frames", "/studio/materials"))).status).toBe(200);
  });

  it("answers 404 for a shop that does not exist", async () => {
    expect((await request(app).get("/api/v1/shops/nobody")).status).toBe(404);
    expect((await request(app).get("/api/v1/shops/nobody/studio/materials")).status).toBe(404);
  });
});

describe("shops in the database", () => {
  it("keeps charges, materials and orders apart", async () => {
    const db = await createTestDatabase();
    const call = callAs(db, "service_role");
    const shop = { slug: "ali-frames", name: "Ali Frames", tagline: "", city: "Lahore", whatsapp: "923001234567", ownerEmail: "a@example.com", passwordHash: "x:y" };
    await call("create_shop", { p_shop: shop });
    await expect(call("create_shop", { p_shop: shop })).rejects.toThrow();
    await expect(callAs(db, "anon")("create_shop", { p_shop: { ...shop, slug: "hacker" } })).rejects.toThrow(/permission denied/);

    // The same SKUs as the first shop are allowed.
    for (const item of starterItems) {
      const row = { ...toNewRow(item), shop_id: "ali-frames" };
      const names = Object.keys(row);
      await db.query(`insert into ${TABLES[item.kind].table} (${names.join(", ")}) values (${names.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
    }

    const { rows: rules } = await db.query<{ id: number; version: number }>("select id, version from price_rules where shop_id = 'ali-frames'");
    expect(rules).toHaveLength(1);
    const tiers = async (slug: string) => (await db.query("select kind, tier, min_qty, discount_pct from price_tiers where shop_id = $1 order by id", [slug])).rows;
    expect(await tiers("ali-frames")).toEqual(await tiers("framequote"));

    const breakdown = { unitPricePaisa: 100, qty: 1, totalPaisa: 100 } as never;
    const store = new SupabaseOrderStore(call, "ali-frames");
    const main = new SupabaseOrderStore(call);
    const made = await store.create({
      customerName: "Test Buyer", phone: "03000000001", address: "House 1", city: "Lahore", payment: "cod", totalPaisa: 100,
      items: [{ label: "Frame", request: {}, breakdown, priceRuleId: rules[0].id }],
    });
    expect((await store.list()).map((o) => o.code)).toEqual([made.code]);
    expect(await main.list()).toEqual([]);
    expect(await main.get(made.code)).toBeNull();
    expect(await main.changeStatus(made.code, "confirmed", "printing")).toBeNull();
    expect((await store.changeStatus(made.code, "confirmed", "printing"))?.status).toBe("printing");

    // Visitors cannot read the owners' logins.
    await db.exec("set role anon");
    expect((await db.query("select * from shops")).rows).toEqual([]);
    await db.close();
  }, 60_000);
});
