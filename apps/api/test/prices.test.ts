import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { MemoryOrderStore } from "../src/orders/memory-store.js";
import { MemoryPriceStore } from "../src/prices/store.js";

const admin = { "x-admin-key": "test-key" };
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  process.env.ADMIN_KEY = "test-key";
  process.env.QUOTE_TOKEN_SECRET = "test-secret";
  app = createApp({ prices: new MemoryPriceStore(), orders: new MemoryOrderStore() });
});

const setPrice = (path: string, pricePaisa: unknown) => request(app).patch(`/api/v1/admin/prices/${path}`).set(admin).send({ pricePaisa });
const quote = () =>
  request(app)
    .post("/api/v1/pricing/quote")
    .send({ mouldingSku: "mld-walnut-classic", matSku: "mat-ivory", widthMm: 406, heightMm: 508, matBorderMm: 51, matLayers: 1, qty: 1 });

describe("admin prices", () => {
  it("needs the admin key to read or change prices", async () => {
    expect((await request(app).get("/api/v1/admin/prices")).status).toBe(401);
    const res = await request(app).patch("/api/v1/admin/prices/mat/mat-ivory").send({ pricePaisa: 20000 });
    expect(res.status).toBe(401);
  });

  it("lists everything on sale, without hidden items", async () => {
    const { body } = await request(app).get("/api/v1/admin/prices").set(admin);
    const skus = body.map((row: { sku: string }) => row.sku);
    expect(skus).toEqual(expect.arrayContaining(["mld-walnut-classic", "mat-ivory", "glz-clear", "hw-wall-hook"]));
    expect(skus).not.toContain("mld-old-teak");
    expect(skus).not.toContain("glz-none");
  });

  it("uses the new frame price in quotes, the studio and the frames page", async () => {
    const before = (await quote()).body;
    expect((await setPrice("frame/mld-walnut-classic", 60000)).status).toBe(200);
    const after = (await quote()).body;
    expect(Math.abs(after.breakdown.mouldingPaisa - 2 * before.breakdown.mouldingPaisa)).toBeLessThanOrEqual(1);

    const studio = (await request(app).get("/api/v1/studio/materials")).body;
    expect(studio.mouldings.find((m: { id: string }) => m.id === "mld-walnut-classic").pricePerFtPaisa).toBe(60000);

    // 8 x 10 in: Rs 450 + 36 inches x Rs 60
    const product = (await request(app).get("/api/v1/catalog/products/walnut-classic")).body;
    expect(product.fromPricePaisa).toBe(261000);
  });

  it("uses new mat prices in quotes", async () => {
    const before = (await quote()).body.breakdown.matPaisa;
    await setPrice("mat/mat-ivory", 36000);
    expect(Math.abs((await quote()).body.breakdown.matPaisa - 2 * before)).toBeLessThanOrEqual(1);
  });

  it.each([0, -100, 150, 1.5, "20000", 10_000_100, null])("refuses the price %s", async (price) => {
    expect((await setPrice("mat/mat-ivory", price)).status).toBe(400);
  });

  it("answers 404 for unknown items, the wrong kind and No glazing", async () => {
    for (const path of ["frame/nope", "paint/mat-ivory", "frame/mat-ivory", "glass/glz-none"]) {
      expect((await setPrice(path, 20000)).status).toBe(404);
    }
  });
});
