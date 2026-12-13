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
const quote = (qty = 1) =>
  request(app)
    .post("/api/v1/pricing/quote")
    .send({ mouldingSku: "mld-walnut-classic", matSku: "mat-ivory", widthMm: 406, heightMm: 508, matBorderMm: 51, matLayers: 1, qty });

describe("admin charges", () => {
  const read = async () => (await request(app).get("/api/v1/admin/charges").set(admin)).body;
  const save = (charges: object) => request(app).put("/api/v1/admin/charges").set(admin).send(charges);

  it("needs the admin key", async () => {
    expect((await request(app).get("/api/v1/admin/charges")).status).toBe(401);
    expect((await request(app).put("/api/v1/admin/charges").send({})).status).toBe(401);
  });

  it("uses new labour charges and discounts in quotes and on the frame page", async () => {
    const charges = await read();
    for (const band of charges.labour) band.paisa = 200000;
    charges.discounts[0].discountPct = 7;
    expect((await save(charges)).status).toBe(200);

    expect((await quote()).body.breakdown.labourPaisa).toBe(200000);
    expect((await quote(5)).body.breakdown.discountPct).toBe(7);
    const product = (await request(app).get("/api/v1/catalog/products/walnut-classic")).body;
    expect(product.quantityBreaks[1]).toEqual({ minQty: 5, discountPercent: 7 });
  });

  it("never sells below the lowest price", async () => {
    await save({ ...(await read()), minPricePaisa: 5_000_000 });
    expect((await quote()).body.breakdown.unitPricePaisa).toBe(5_000_000);
  });

  it("refuses wrong charges and keeps the old ones", async () => {
    const charges = await read();
    const wrong = [
      { ...charges, minPricePaisa: 0 },
      { ...charges, labour: [] },
      { ...charges, labour: charges.labour.map((b: object) => ({ ...b, paisa: -100 })) },
      { ...charges, discounts: charges.discounts.map((d: object) => ({ ...d, discountPct: 90 })) },
      { ...charges, discounts: charges.discounts.map((d: object, i: number) => ({ ...d, discountPct: 9 - i })) },
    ];
    for (const body of wrong) expect((await save(body)).status).toBe(400);
    expect(await read()).toEqual(charges);
  });
});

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
