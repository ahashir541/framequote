import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { seedCatalogSource } from "../src/catalog/source.js";
import { MemoryOrderStore } from "../src/orders/memory-store.js";
import { loadFromCatalog, type LoadPricingData } from "../src/pricing-data.js";

/*
  The 5 acceptance tests from docs/BUILD_PLAN.md, run against the API.
  docs/TEST_RESULTS.md records the same tests done by hand in the browser.
*/

process.env.QUOTE_TOKEN_SECRET ??= "test-secret";
process.env.ADMIN_KEY = "test-admin-key";
const admin = { "x-admin-key": "test-admin-key" };

// 30 × 42 in, one white mat (51 mm border), clear glass, quantity 2
const frame = {
  mouldingSku: "mld-golden-crystal",
  matSku: "mat-white",
  glazingSku: "glz-clear",
  widthMm: 762,
  heightMm: 1067,
  matBorderMm: 51,
  matLayers: 1,
  qty: 2,
};
const customer = { name: "Ayesha Khan", phone: "0300-1234567", address: "House 12, Gulberg", city: "Lahore" };
const orderBody = { customer, payment: "cod", items: [{ ...frame, label: "Golden Crystal, 30 × 42 in" }] };

let app: ReturnType<typeof createApp>;
let minPricePaisa: number | undefined;

beforeEach(() => {
  minPricePaisa = undefined;
  const load = loadFromCatalog(seedCatalogSource);
  // The same price rules as normal, but a test can change the minimum price.
  const loadPricing: LoadPricingData = async (ids) => {
    const data = await load(ids);
    if (!data || minPricePaisa === undefined) return data;
    return { ...data, rules: { ...data.rules, minPricePaisa } };
  };
  app = createApp({ loadPricing, orders: new MemoryOrderStore() });
});

const quote = (body: object) => request(app).post("/api/v1/pricing/quote").send(body);
const placeOrder = (body: object = orderBody) => request(app).post("/api/v1/orders").send(body);
const listOrders = () => request(app).get("/api/v1/admin/orders").set(admin);

describe("acceptance tests", () => {
  it("1. prices 30 × 42 in with the formula, and refuses zero or negative sizes", async () => {
    const res = await quote(frame);
    expect(res.status).toBe(200);

    // Worked out by hand. Glass size with the mat: 864 × 1169 mm.
    const squareFeet = (864 * 1169) / 92903;
    const moulding = Math.round(((2 * (864 + 1169 + 4 * 45) * 1.1) / 304.8) * 32000);
    const mat = Math.round(squareFeet * 18000);
    const glass = Math.round(squareFeet * 25000);
    const labour = 120000; // 80.04 united inches, just over 80, so the largest band
    expect(res.body.breakdown.unitPricePaisa).toBe(moulding + mat + glass + labour);
    expect(res.body.breakdown.totalPaisa).toBe(2 * (moulding + mat + glass + labour));

    expect((await quote({ ...frame, widthMm: 0 })).status).toBe(400);
    // Frames are 4 to 60 inches.
    expect((await quote({ ...frame, widthMm: 100 })).status).toBe(400);
    expect((await quote({ ...frame, widthMm: 102, heightMm: 1524 })).status).toBe(200);
    expect((await quote({ ...frame, heightMm: 1525 })).status).toBe(400);
    expect((await quote({ ...frame, heightMm: -5 })).status).toBe(400);
  });

  it("2. shows a new order to the admin, also after a refresh", async () => {
    const { body: placed } = await placeOrder();
    for (let refresh = 0; refresh < 2; refresh++) {
      const { body: orders } = await listOrders();
      expect(orders).toHaveLength(1);
      expect(orders[0]).toMatchObject({ code: placed.code, customerName: "Ayesha Khan", totalPaisa: placed.totalPaisa });
    }
  });

  it("3. shows the customer each stage the admin sets; a wrong phone shows nothing", async () => {
    const { body: placed } = await placeOrder();
    for (const to of ["printing", "assembly", "qc_packing"]) {
      const res = await request(app).patch(`/api/v1/admin/orders/${placed.code}/status`).set(admin).send({ to });
      expect(res.status).toBe(200);
    }

    const tracked = await request(app).post("/api/v1/track").send({ code: placed.code, phone: customer.phone });
    expect(tracked.body.status).toBe("qc_packing");
    expect(tracked.body.timeline).toHaveLength(4);

    const wrong = await request(app).post("/api/v1/track").send({ code: placed.code, phone: "0311-1111111" });
    expect(wrong.status).toBe(404);
    expect(wrong.body).toEqual({ error: "Order not found" });
  });

  it("4. keeps an old order's total when a price rule changes", async () => {
    const { body: placed } = await placeOrder();
    minPricePaisa = 9_000_000; // every new frame now costs at least Rs 90,000

    const { body: newer } = await placeOrder();
    expect(newer.totalPaisa).toBe(18_000_000);

    const { body: orders } = await listOrders();
    const old = orders.find((order: { code: string }) => order.code === placed.code);
    expect(old.totalPaisa).toBe(placed.totalPaisa);
  });

  it("5. rejects an order with an edited price and uses the server price", async () => {
    const edited = { ...orderBody, items: [{ ...orderBody.items[0], unitPricePaisa: 100 }] };
    expect((await placeOrder(edited)).status).toBe(400);
    expect((await placeOrder({ ...orderBody, totalPaisa: 100 })).status).toBe(400);
    expect((await listOrders()).body).toHaveLength(0);

    const { body: quoted } = await quote(frame);
    const { body: placed } = await placeOrder();
    expect(placed.totalPaisa).toBe(quoted.breakdown.totalPaisa);
  });
});
