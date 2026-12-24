import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { MemoryOrderStore } from "../src/orders/memory-store.js";
import { SupabaseOrderStore } from "../src/orders/supabase-store.js";
import { callAs, createTestDatabase } from "./test-database.js";

/* What the shop needs to make an order and be paid for it: the picture and the bank details. */

const admin = { "x-admin-key": "right-password" };
let app: ReturnType<typeof createApp>;
beforeEach(() => {
  vi.stubEnv("ADMIN_KEY", "right-password");
  vi.stubEnv("ADMIN_EMAIL", "");
  vi.stubEnv("SUPABASE_URL", "");
  app = createApp({ orders: new MemoryOrderStore() });
});
afterEach(() => vi.unstubAllEnvs());

const frame = { label: "Black Matte, 12 × 16 in", mouldingSku: "mld-black-matte", widthMm: 305, heightMm: 406, qty: 1 };
const body = {
  customer: { name: "Ayesha Khan", phone: "0300-1234567", address: "House 12, Gulberg", city: "Lahore" },
  payment: "cod",
  items: [frame],
};
const place = (extra: object = {}, to = "/api/v1") => request(app).post(`${to}/orders`).send({ ...body, ...extra });
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

async function upload(to = "/api/v1") {
  const started = await request(app).post(`${to}/pictures`).send({ type: "image/jpeg" });
  expect(started.status).toBe(201);
  const sent = await request(app).put(new URL(started.body.uploadUrl).pathname).set("content-type", "image/jpeg").send(JPEG);
  expect(sent.status).toBe(200);
  return started.body.id as string;
}

describe("the customer's own picture", () => {
  it("reaches the shop with the order, and only the admin can download it", async () => {
    const uploadId = await upload();
    const placed = await place({ items: [frame, { ...frame, picture: { title: "Customer's own picture", uploadId } }] });
    expect(placed.status).toBe(201);
    const { code } = placed.body;

    const [order] = (await request(app).get("/api/v1/admin/orders").set(admin)).body;
    expect(order.items[1].picture).toEqual({ title: "Customer's own picture", uploadId });

    const file = await request(app).get(`/api/v1/admin/orders/${code}/pictures/1`).set(admin);
    expect(file.body.fileName).toBe(`${code}-2.jpg`);
    expect(file.body.url).toBe(`data:image/jpeg;base64,${JPEG.toString("base64")}`);

    expect((await request(app).get(`/api/v1/admin/orders/${code}/pictures/1`)).status).toBe(401);
    expect((await request(app).get(`/api/v1/admin/orders/${code}/pictures/0`).set(admin)).status).toBe(404); // no upload on this line
    const tracked = await request(app).post("/api/v1/track").send({ code, phone: "03001234567" });
    expect(tracked.text).not.toContain(uploadId);
  });

  it("refuses an order whose picture never arrived, or with a made-up id", async () => {
    const started = await request(app).post("/api/v1/pictures").send({ type: "image/png" });
    const missing = await place({ items: [{ ...frame, picture: { title: "Mine", uploadId: started.body.id } }] });
    expect(missing.status).toBe(400);
    expect(missing.body.error).toContain("We do not have your picture");
    expect((await place({ items: [{ ...frame, picture: { title: "Mine", uploadId: "../other-shop/secret.jpg" } }] })).status).toBe(400);
  });

  it("takes only JPEG and PNG", async () => {
    expect((await request(app).post("/api/v1/pictures").send({ type: "image/svg+xml" })).status).toBe(400);
  });

  it("belongs to one shop only", async () => {
    await request(app).post("/api/v1/shops").send({ name: "Ali Frames", city: "Lahore", whatsapp: "03001234567", email: "ali@example.com", password: "ali-password" });
    const uploadId = await upload("/api/v1/shops/ali-frames");
    const items = [{ ...frame, picture: { title: "Mine", uploadId } }];
    expect((await place({ items }, "/api/v1/shops/ali-frames")).status).toBe(201);
    expect((await place({ items })).status).toBe(400);
  });

  it("is saved in the database with its order line", async () => {
    const db = await createTestDatabase();
    app = createApp({ orders: new SupabaseOrderStore(callAs(db, "service_role")) });
    await place({ items: [{ ...frame, picture: { title: "Water Lilies by Claude Monet" } }] });
    const [order] = (await request(app).get("/api/v1/admin/orders").set(admin)).body;
    expect(order.items[0].picture).toEqual({ title: "Water Lilies by Claude Monet" });
    expect((await db.query("select bank_details from shops")).rows).toEqual([{ bank_details: "" }]);
    await db.close();
  }, 60_000);
});

describe("bank transfer", () => {
  const save = (bankDetails: string) => request(app).put("/api/v1/admin/bank-details").set(admin).send({ bankDetails });

  it("is refused until the shop has filled in its bank details", async () => {
    expect((await request(app).get("/api/v1/payment")).body).toEqual({ bankTransfer: false });
    expect((await place({ payment: "bank_transfer" })).status).toBe(400);
    expect((await place()).status).toBe(201);
  });

  it("gives the bank details only to a customer who chose it", async () => {
    expect((await save("Test Bank\nFrameQuote\n0000-1111")).status).toBe(200);
    expect((await request(app).get("/api/v1/payment")).body).toEqual({ bankTransfer: true });
    expect((await place({ payment: "bank_transfer" })).body.bankDetails).toBe("Test Bank\nFrameQuote\n0000-1111");
    expect((await place()).body).not.toHaveProperty("bankDetails");
  });

  it("can only be changed by the admin", async () => {
    expect((await request(app).put("/api/v1/admin/bank-details").send({ bankDetails: "Thief" })).status).toBe(401);
    expect((await save("x".repeat(301))).status).toBe(400);
  });
});

describe("limits", () => {
  it("blocks the main admin login after 10 wrong passwords, but never for right ones", async () => {
    const login = (key: string) => request(app).get("/api/v1/admin/orders").set({ "x-admin-key": key });
    for (let i = 0; i < 12; i++) expect((await login("right-password")).status).toBe(200);
    for (let i = 0; i < 10; i++) expect((await login("wrong")).status).toBe(401);
    expect((await login("wrong")).status).toBe(429);
    expect((await login("right-password")).status).toBe(429);
  });

  it("stops one person after 20 orders in an hour. Orders that were refused do not count", async () => {
    for (let i = 0; i < 5; i++) expect((await place({ payment: "gold" })).status).toBe(400);
    for (let i = 0; i < 20; i++) expect((await place()).status).toBe(201);
    expect((await place()).status).toBe(429);
  });
});
