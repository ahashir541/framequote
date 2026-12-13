import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { canMove } from "../src/orders/stages.js";

const app = createApp();
process.env.ADMIN_KEY = "test-admin";
const admin = { "x-admin-key": "test-admin" };
const item = { label: "Golden frame", mouldingSku: "golden-crystal", widthMm: 300, heightMm: 400, qty: 1 };
const order = {
  customer: { name: "Ayesha Khan", phone: "0300-1234567", address: "House 12, Street 4, Gulberg", city: "Lahore" },
  payment: "cod",
  items: [item],
};

async function place(extra = {}) {
  const products = await request(app).get("/api/v1/studio/materials");
  const sku = products.body.mouldings[0].id;
  return request(app).post("/api/v1/orders").send({ ...order, items: [{ ...item, mouldingSku: sku }], ...extra });
}

describe("orders", () => {
  it("creates an order with a server-side price and an FQ code", async () => {
    const res = await place();
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^FQ-\d{4}$/);
    expect(res.body.totalPaisa).toBeGreaterThan(0);
  });

  it("rejects a client-sent price", async () => {
    const res = await request(app).post("/api/v1/orders").send({ ...order, items: [{ ...item, price: 1 }] });
    expect(res.status).toBe(400);
  });

  it("rejects a bad phone number", async () => {
    const res = await place({ customer: { ...order.customer, phone: "12345" } });
    expect(res.status).toBe(400);
  });

  it("tracks only with the right phone", async () => {
    const { body } = await place();
    expect((await request(app).get(`/api/v1/orders/track?code=${body.code}&phone=03001234567`)).status).toBe(200);
    expect((await request(app).get(`/api/v1/orders/track?code=${body.code}&phone=03009999999`)).status).toBe(404);
  });

  it("returns the gift message for a gift order", async () => {
    const { body } = await place({ gift: { from: "Ali", to: "Ammi", message: "Happy birthday!" } });
    const gift = await request(app).get(`/api/v1/gifts/${body.giftToken}`);
    expect(gift.body).toMatchObject({ from: "Ali", to: "Ammi", message: "Happy birthday!" });
  });
});

describe("admin status updates", () => {
  it("needs the admin key", async () => {
    expect((await request(app).get("/api/v1/admin/orders")).status).toBe(401);
  });

  it("moves forward, records history and gives a WhatsApp link", async () => {
    const { body } = await place();
    const res = await request(app).patch(`/api/v1/admin/orders/${body.code}/status`).set(admin).send({ to: "printing" });
    expect(res.status).toBe(200);
    expect(res.body.history).toHaveLength(2);
    expect(res.body.whatsappUrl).toContain("https://wa.me/923001234567");
  });

  it("returns 409 for an illegal jump", async () => {
    const { body } = await place();
    const res = await request(app).patch(`/api/v1/admin/orders/${body.code}/status`).set(admin).send({ to: "delivered" });
    expect(res.status).toBe(409);
  });
});

describe("canMove", () => {
  it.each([
    ["confirmed", "printing", true],
    ["confirmed", "assembly", false],
    ["shipped", "delivered", true],
    ["delivered", "on_hold", false],
    ["assembly", "on_hold", true],
    ["qc_packing", "cancelled", true],
    ["shipped", "cancelled", false],
    ["printing", "confirmed", false],
  ] as const)("%s -> %s is %s", (from, to, ok) => {
    expect(canMove(from, to)).toBe(ok);
  });
  it("resumes from on_hold only to the paused stage", () => {
    expect(canMove("on_hold", "assembly", "assembly")).toBe(true);
    expect(canMove("on_hold", "shipped", "assembly")).toBe(false);
  });

  it("refuses admin when ADMIN_KEY is not set", async () => {
    const saved = process.env.ADMIN_KEY;
    delete process.env.ADMIN_KEY;
    expect((await request(app).get("/api/v1/admin/orders").set(admin)).status).toBe(503);
    process.env.ADMIN_KEY = saved;
  });

  it("hides prices and blocks after 5 wrong tracking tries", async () => {
    const fresh = createApp();
    const { body } = await request(fresh).post("/api/v1/orders").send({ ...order, items: [{ ...item, mouldingSku: "mld-golden-crystal" }] });
    const ok = await request(fresh).get(`/api/v1/orders/track?code=${body.code}&phone=03001234567`);
    expect(ok.body.totalPaisa).toBeUndefined();
    expect(ok.body.items[0].totalPaisa).toBeUndefined();
    for (let i = 0; i < 5; i++) await request(fresh).get(`/api/v1/orders/track?code=${body.code}&phone=03009999999`);
    expect((await request(fresh).get(`/api/v1/orders/track?code=${body.code}&phone=03001234567`)).status).toBe(429);
  });
});
