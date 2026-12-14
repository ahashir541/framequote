import type { PGlite } from "@electric-sql/pglite";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { glazingRows, hardwareRows, matRows, productRows } from "../src/catalog/seed-data.js";
import { seedCatalogSource } from "../src/catalog/source.js";
import { SupabaseOrderStore } from "../src/orders/supabase-store.js";
import { loadFromCatalog, type LoadPricingData } from "../src/pricing-data.js";
import { callAs, createTestDatabase } from "./test-database.js";

process.env.ADMIN_KEY = "test-admin-key";
const admin = { "x-admin-key": "test-admin-key" };
const PHONE = "0300-1234567";
const golden = { label: "Golden Crystal, 8 × 10 in", mouldingSku: "mld-golden-crystal", widthMm: 203, heightMm: 254, qty: 2 };
const black = { label: "Black Matte, 12 × 16 in", mouldingSku: "mld-black-matte", glazingSku: "glz-clear", widthMm: 305, heightMm: 406, qty: 1 };
const orderBody = {
  customer: { name: "Ayesha Khan", phone: PHONE, address: "House 12, Gulberg", city: "Lahore" },
  payment: "cod",
  items: [golden, black],
};

let db: PGlite;
let app: ReturnType<typeof createApp>;
let minPricePaisa: number | undefined;

beforeAll(async () => {
  db = await createTestDatabase();
}, 60_000);
afterAll(() => db.close());

beforeEach(async () => {
  await db.exec("delete from orders");
  minPricePaisa = undefined;
  const load = loadFromCatalog(seedCatalogSource);
  const loadPricing: LoadPricingData = async (ids) => {
    const data = await load(ids);
    if (!data || minPricePaisa === undefined) return data;
    return { ...data, rules: { ...data.rules, minPricePaisa } };
  };
  app = createApp({ loadPricing, orders: new SupabaseOrderStore(callAs(db, "service_role")) });
});

const place = (body: object = orderBody) => request(app).post("/api/v1/orders").send(body);
const move = (code: string, body: object) => request(app).patch(`/api/v1/admin/orders/${code}/status`).set(admin).send(body);
const count = async (table: string) => (await db.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0].n;

describe("orders saved in the database", () => {
  it("creates one row in orders and one row per line in order_items", async () => {
    const res = await place();
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^FQ-\d{4}$/);

    const { rows: orders } = await db.query<Record<string, unknown>>("select * from orders");
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      code: res.body.code,
      customer_name: "Ayesha Khan",
      phone: "03001234567",
      city: "Lahore",
      payment: "cod",
      status: "confirmed",
    });
    expect(Number(orders[0].total_paisa)).toBe(res.body.totalPaisa);

    const { rows: items } = await db.query<Record<string, unknown>>("select * from order_items order by line_no");
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ price_rule_id: 1, qty: 2, snapshot: { label: golden.label, request: { widthMm: 203 } } });
    expect(items[1]).toMatchObject({ price_rule_id: 1, qty: 1, snapshot: { label: black.label } });
  });

  it("saves the customer's note and shows it only to the admin", async () => {
    const res = await place({ ...orderBody, notes: "  Please call before delivery " });
    expect(res.status).toBe(201);
    expect(res.body).not.toHaveProperty("notes");

    const list = await request(app).get("/api/v1/admin/orders").set(admin);
    expect(list.body[0].notes).toBe("Please call before delivery");

    const tracked = await request(app).post("/api/v1/track").send({ code: res.body.code, phone: PHONE });
    expect(JSON.stringify(tracked.body)).not.toContain("Please call");
  });

  it("works without a note, and refuses a very long one", async () => {
    expect((await place()).status).toBe(201);
    expect((await place({ ...orderBody, notes: "x".repeat(301) })).status).toBe(400);
  });

  it("gives every order the next code", async () => {
    const first = (await place()).body.code as string;
    const second = (await place()).body.code as string;
    expect(Number(second.slice(3))).toBe(Number(first.slice(3)) + 1);
  });

  it("saves nothing if one line fails", async () => {
    const store = new SupabaseOrderStore(callAs(db, "service_role"));
    await place();
    const [order] = await store.list();
    await db.exec("delete from orders");

    const badLine = { ...order.items[0], priceRuleId: 999 }; // no such price rule
    await expect(store.create({ ...order, items: [order.items[0], badLine] })).rejects.toThrow();
    expect(await count("orders")).toBe(0);
    expect(await count("order_items")).toBe(0);
  });

  it("writes each stage change, with its note, to status_history", async () => {
    const { code } = (await place()).body;
    expect((await move(code, { to: "printing" })).status).toBe(200);
    expect((await move(code, { to: "on_hold", note: "Waiting for glass" })).status).toBe(200);
    expect((await move(code, { to: "assembly" })).status).toBe(409); // must go back to printing first
    const resumed = await move(code, { to: "printing" });
    expect(resumed.status).toBe(200);

    expect(resumed.body.history.map((h: { to: string; note: string | null }) => [h.to, h.note])).toEqual([
      ["confirmed", null],
      ["printing", null],
      ["on_hold", "Waiting for glass"],
      ["printing", null],
    ]);
    expect(await count("status_history")).toBe(4);
  });

  it("does not move an order that someone else just moved", async () => {
    const store = new SupabaseOrderStore(callAs(db, "service_role"));
    const { code } = (await place()).body;
    expect(await store.changeStatus(code, "confirmed", "printing")).not.toBeNull();
    expect(await store.changeStatus(code, "confirmed", "cancelled")).toBeNull();
    expect((await store.get(code))?.status).toBe("printing");
  });

  it("tracks an order, lists it for the admin, and opens its gift", async () => {
    const gift = { from: "Ali", to: "Ammi", message: "Happy birthday!", photo: "data:image/jpeg;base64,AAAA" };
    const { code, giftToken } = (await place({ ...orderBody, gift })).body;

    const tracked = await request(app).post("/api/v1/track").send({ code, phone: PHONE });
    expect(tracked.status).toBe(200);
    expect(tracked.body.timeline[0].stage).toBe("confirmed");

    const listed = await request(app).get("/api/v1/admin/orders").set(admin);
    expect(listed.body[0].code).toBe(code);
    expect(listed.text).not.toContain("base64");

    expect((await request(app).get(`/api/v1/gifts/${giftToken}`)).body).toMatchObject(gift);
    expect((await request(app).get("/api/v1/gifts/wrong-token")).status).toBe(404);
  });

  it("saves a very large order", async () => {
    const big = { ...golden, widthMm: 1524, heightMm: 1524, qty: 1000 };
    const res = await place({ ...orderBody, items: [big, big, big, big] });
    expect(res.status).toBe(201);
    expect(res.body.totalPaisa).toBeGreaterThan(2_147_483_647); // more than a normal integer column can hold
  });

  it("does not let a website visitor call the order functions or read orders", async () => {
    const visitor = callAs(db, "anon");
    const { code } = (await place()).body;
    await expect(visitor("list_orders", {})).rejects.toThrow(/permission denied/);
    await expect(visitor("find_order", { p_code: code })).rejects.toThrow(/permission denied/);
    await expect(visitor("place_order", { p_order: {}, p_items: [] })).rejects.toThrow(/permission denied/);
  });
});

describe("price confirmation", () => {
  it("asks the buyer to confirm when the price has changed, and saves nothing", async () => {
    const { totalPaisa } = (await place()).body;
    await db.exec("delete from orders");
    minPricePaisa = 500_000; // the shop raised its minimum price after the buyer filled the cart

    const changed = await place({ ...orderBody, expectedTotalPaisa: totalPaisa });
    expect(changed.status).toBe(409);
    expect(changed.body).toMatchObject({ error: "Price changed", totalPaisa: 1_500_000 });
    expect(changed.body.breakdowns).toHaveLength(2);
    expect(await count("orders")).toBe(0);

    const confirmed = await place({ ...orderBody, expectedTotalPaisa: changed.body.totalPaisa });
    expect(confirmed.status).toBe(201);
    expect(confirmed.body.totalPaisa).toBe(1_500_000);
  });

  it("never charges a total the buyer made up", async () => {
    const res = await place({ ...orderBody, expectedTotalPaisa: 100 });
    expect(res.status).toBe(409);
    expect(await count("orders")).toBe(0);
  });
});

describe("supabase/seed.sql", () => {
  it("has the same materials, prices and rules as the studio catalog", async () => {
    const rows = async (sql: string) => (await db.query(sql)).rows;

    expect(await rows("select sku, face_width_mm, price_per_ft_paisa, is_active from frame_mouldings order by sku")).toEqual(
      productRows
        .map((r) => ({ sku: r.id, face_width_mm: r.faceWidthMm, price_per_ft_paisa: r.pricePerFtPaisa, is_active: r.active }))
        .sort((a, b) => a.sku.localeCompare(b.sku)),
    );
    for (const [table, catalog] of [["matboards", matRows], ["glazing", glazingRows]] as const) {
      expect(await rows(`select sku, price_per_sqft_paisa, is_active from ${table} order by sku`)).toEqual(
        catalog
          .map((r) => ({ sku: r.id, price_per_sqft_paisa: r.pricePerSqftPaisa, is_active: r.active }))
          .sort((a, b) => a.sku.localeCompare(b.sku)),
      );
    }
    expect(await rows("select sku, fee_paisa, is_active from hardware order by sku")).toEqual(
      hardwareRows
        .map((r) => ({ sku: r.id, fee_paisa: r.feePaisa, is_active: r.active }))
        .sort((a, b) => a.sku.localeCompare(b.sku)),
    );

    const data = await loadFromCatalog(seedCatalogSource)({ mouldingSku: "mld-golden-crystal" });
    const [rule] = (await rows("select id, waste_factor, min_price_paisa, labour_bands from price_rules")) as Record<string, unknown>[];
    expect({
      id: rule.id,
      wasteFactor: Number(rule.waste_factor),
      minPricePaisa: rule.min_price_paisa,
      labourBands: (rule.labour_bands as { max_ui: number; paisa: number }[]).map((b) => ({ maxUi: b.max_ui, paisa: b.paisa })),
    }).toEqual(data!.rules);
  });
});
