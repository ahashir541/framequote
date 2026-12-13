import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { OrderStore } from "../src/orders/store.js";

const PHONE = "0300-1234567";
let app: ReturnType<typeof createApp>;
let orders: OrderStore;
let code: string;

// A fresh app for every test, so the attempt counter starts at zero.
beforeEach(async () => {
  orders = new OrderStore();
  app = createApp({ orders });
  const res = await request(app)
    .post("/api/v1/orders")
    .send({
      customer: { name: "Ayesha Khan", phone: PHONE, address: "House 12, Gulberg", city: "Lahore" },
      payment: "cod",
      items: [{ label: "Golden Crystal", mouldingSku: "mld-golden-crystal", widthMm: 203, heightMm: 254, qty: 2 }],
    });
  code = res.body.code;
});

const track = (body: object) => request(app).post("/api/v1/track").send(body);

describe("POST /api/v1/track", () => {
  it("returns the stage timeline when the code and phone match", async () => {
    const res = await track({ code, phone: PHONE });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      code,
      status: "confirmed",
      timeline: [{ stage: "confirmed", at: expect.any(String) }],
      items: [{ label: "Golden Crystal", qty: 2 }],
    });
  });

  it("accepts a small-letter code and a phone without the dash", async () => {
    expect((await track({ code: code.toLowerCase(), phone: "03001234567" })).status).toBe(200);
  });

  it("never sends the price, name, address, phone or admin note", async () => {
    orders.get(code)!.history.push({ from: "confirmed", to: "on_hold", note: "secret note", at: new Date().toISOString() });
    const res = await track({ code, phone: PHONE });
    expect(res.status).toBe(200);
    expect(res.text).not.toMatch(/paisa|price|ayesha|gulberg|lahore|0300|secret note/i);
  });

  it("gives the same answer for a wrong phone and an unknown code", async () => {
    const wrongPhone = await track({ code, phone: "0311-1111111" });
    const unknownCode = await track({ code: "FQ-9999", phone: PHONE });
    expect(wrongPhone.status).toBe(404);
    expect(unknownCode.status).toBe(404);
    expect(unknownCode.body).toEqual(wrongPhone.body);
  });

  it("returns 400 for a badly written phone or an extra field", async () => {
    expect((await track({ code, phone: "12345" })).status).toBe(400);
    expect((await track({ code, phone: PHONE, admin: true })).status).toBe(400);
  });

  it("blocks after 5 wrong attempts, even with the right phone", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await track({ code, phone: "0311-1111111" })).status).toBe(404);
    }
    const blocked = await track({ code, phone: PHONE });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too many/i);
    expect(blocked.headers["retry-after"]).toBeDefined();
  });

  it("does not count correct lookups or typing mistakes as failures", async () => {
    for (let i = 0; i < 8; i++) {
      expect((await track({ code, phone: PHONE })).status).toBe(200);
      expect((await track({ code, phone: "123" })).status).toBe(400);
    }
  });

  it("no longer answers the old GET address", async () => {
    expect((await request(app).get(`/api/v1/orders/track?code=${code}&phone=03001234567`)).status).toBe(404);
  });
});
