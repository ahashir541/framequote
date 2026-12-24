import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { MemoryOrderStore } from "../src/orders/memory-store.js";
import type { Item } from "../src/prices/items.js";
import { MemoryPriceStore, TABLES, fromRow, toNewRow } from "../src/prices/store.js";
import { createTestDatabase } from "./test-database.js";

const admin = { "x-admin-key": "test-key" };
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  process.env.ADMIN_KEY = "test-key";
  process.env.QUOTE_TOKEN_SECRET = "test-secret";
  app = createApp({ prices: new MemoryPriceStore(), orders: new MemoryOrderStore() });
});

const change = (sku: string, body: object) => request(app).patch(`/api/v1/admin/items/${sku}`).set(admin).send(body);
const setPrice = (sku: string, pricePaisa: unknown) => change(sku, { pricePaisa });
const add = (body: object) => request(app).post("/api/v1/admin/items").set(admin).send(body);
const listItems = async (): Promise<Item[]> => (await request(app).get("/api/v1/admin/items").set(admin)).body;
const studio = async () => (await request(app).get("/api/v1/studio/materials")).body;
const product = (slug: string) => request(app).get(`/api/v1/catalog/products/${slug}`);

// A 1 x 1 pixel PNG.
const PHOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const FRAME = { kind: "frame", name: "Royal Oak", pricePaisa: 40000, hex: "#8a5a2b", faceWidthMm: 38, depthMm: 20, material: "wood", colour: "natural", style: "classic", finish: "Oiled oak" };
const quote = (qty = 1, mouldingSku = "mld-walnut-classic") =>
  request(app)
    .post("/api/v1/pricing/quote")
    .send({ mouldingSku, matSku: "mat-ivory", widthMm: 406, heightMm: 508, matBorderMm: 51, matLayers: 1, qty });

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
  it("needs the admin key to read, add or change items", async () => {
    expect((await request(app).get("/api/v1/admin/items")).status).toBe(401);
    expect((await request(app).post("/api/v1/admin/items").send(FRAME)).status).toBe(401);
    expect((await request(app).patch("/api/v1/admin/items/mat-ivory").send({ pricePaisa: 20000 })).status).toBe(401);
  });

  it("lists every item, and marks the hidden ones", async () => {
    const items = await listItems();
    expect(items.find((item) => item.sku === "mld-walnut-classic")).toMatchObject({ kind: "frame", active: true, pricePaisa: 30000 });
    expect(items.find((item) => item.sku === "mld-old-teak")?.active).toBe(false);
    expect(items.some((item) => item.sku === "glz-none")).toBe(false);
  });

  it("uses the new frame price in quotes, the studio and the frames page", async () => {
    const before = (await quote()).body;
    expect((await setPrice("mld-walnut-classic", 60000)).status).toBe(200);
    const after = (await quote()).body;
    expect(Math.abs(after.breakdown.mouldingPaisa - 2 * before.breakdown.mouldingPaisa)).toBeLessThanOrEqual(1);
    expect((await studio()).mouldings.find((m: { id: string }) => m.id === "mld-walnut-classic").pricePerFtPaisa).toBe(60000);

    // 8 x 10 in: Rs 450 + 36 inches x Rs 60
    expect((await product("walnut-classic")).body.fromPricePaisa).toBe(261000);
  });

  it.each([0, -100, 150, 1.5, "20000", 10_000_100, null])("refuses the price %s", async (price) => {
    expect((await setPrice("mat-ivory", price)).status).toBe(400);
  });

  it("answers 404 for unknown items and No glazing", async () => {
    for (const sku of ["nope", "glz-none"]) expect((await setPrice(sku, 20000)).status).toBe(404);
  });
});

describe("adding and hiding items", () => {
  it("shows a new frame on the frames page and in the studio, and prices it", async () => {
    expect((await add({ ...FRAME, photo: PHOTO })).status).toBe(201);

    const { body } = await product("royal-oak");
    expect(body).toMatchObject({ name: "Royal Oak", fromPricePaisa: 189000, photoUrl: PHOTO, swatch: { base: "#8a5a2b" } });
    expect((await studio()).mouldings.map((m: { id: string }) => m.id)).toContain("mld-royal-oak");
    expect((await quote(1, "mld-royal-oak")).status).toBe(200);
  });

  it("adds borders, glass, hanging items and pictures to the studio", async () => {
    expect((await add({ kind: "mat", name: "Sky Blue", pricePaisa: 19000, hex: "#AACCEE" })).status).toBe(201);
    expect((await add({ kind: "glass", name: "Museum Glass", pricePaisa: 90000 })).status).toBe(201);
    expect((await add({ kind: "hanging", name: "Heavy hook", pricePaisa: 25000 })).status).toBe(201);
    expect((await add({ kind: "picture", name: "Quetta Hills", photo: PHOTO })).status).toBe(201);

    const { mats, glazing, hardware, pictures } = await studio();
    expect(mats.at(-1)).toMatchObject({ id: "mat-sky-blue", hex: "#aaccee" });
    expect(glazing.at(-1)).toMatchObject({ id: "glz-museum-glass" });
    expect(hardware.at(-1)).toMatchObject({ id: "hw-heavy-hook" });
    expect(pictures).toEqual([{ id: "art-quetta-hills", name: "Quetta Hills", photoUrl: PHOTO }]);
  });

  it("refuses a name that is already used", async () => {
    expect((await add({ ...FRAME, name: "walnut  classic" })).status).toBe(409);
    expect((await add({ kind: "glass", name: "None", pricePaisa: 100 })).status).toBe(409);
  });

  it("refuses wrong details", async () => {
    const wrong = [
      { ...FRAME, name: "!!" },
      { ...FRAME, hex: "red" },
      { ...FRAME, faceWidthMm: 900 },
      { ...FRAME, material: "gold" },
      { ...FRAME, sku: "mld-mine" },
      { kind: "picture", name: "No photo" },
      { kind: "paint", name: "Red paint", pricePaisa: 100 },
    ];
    for (const body of wrong) expect((await add(body)).status).toBe(400);
  });

  it("accepts only real photos", async () => {
    const script = Buffer.from("<script>alert(1)</script>").toString("base64");
    for (const photo of [`data:image/svg+xml;base64,${script}`, `data:image/png;base64,${script}`, "https://example.com/a.png"]) {
      expect((await change("mat-ivory", { photo })).status).toBe(400);
    }
    expect((await change("glz-clear", { photo: PHOTO })).status).toBe(400);
    expect((await change("mat-ivory", { photo: PHOTO })).body.photoUrl).toBe(PHOTO);
  });

  it("hides an item from customers and shows it again", async () => {
    await change("mld-walnut-classic", { active: false });
    expect((await product("walnut-classic")).status).toBe(404);
    expect((await quote()).status).toBe(404);
    await change("mld-walnut-classic", { active: true });
    expect((await quote()).status).toBe(200);
  });

  it("keeps at least one frame on sale", async () => {
    const frames = (await listItems()).filter((item) => item.kind === "frame" && item.active);
    for (const frame of frames.slice(1)) expect((await change(frame.sku, { active: false })).status).toBe(200);
    expect((await change(frames[0].sku, { active: false })).status).toBe(400);
  });
});

describe("the wood strip of a frame", () => {
  it("is sent to the studio and the frames page, and can be taken away", async () => {
    expect((await change("mld-walnut-classic", { strip: PHOTO })).status).toBe(200);
    const inStudio = async () => (await studio()).mouldings.find((m: { id: string }) => m.id === "mld-walnut-classic");
    expect((await inStudio()).stripUrl).toBe(PHOTO);
    expect((await product("walnut-classic")).body).toMatchObject({ stripUrl: PHOTO });

    expect((await change("mld-walnut-classic", { strip: null })).status).toBe(200);
    expect((await inStudio()).stripUrl).toBeUndefined();
  });

  it("can be added with a new frame", async () => {
    expect((await add({ ...FRAME, strip: PHOTO })).status).toBe(201);
    expect((await product("royal-oak")).body.stripUrl).toBe(PHOTO);
  });

  it("must be a real photo, and only frames have one", async () => {
    expect((await change("mld-walnut-classic", { strip: "https://example.com/a.png" })).status).toBe(400);
    expect((await change("mat-ivory", { strip: PHOTO })).status).toBe(400);
    expect((await request(app).patch("/api/v1/admin/items/mld-walnut-classic").send({ strip: PHOTO })).status).toBe(401);
  });
});

describe("a sample of a frame", () => {
  const SAMPLE = { ...FRAME, name: "Dark Walnut", code: "FG006-360S", description: "Gold inner line", strip: PHOTO, drawing: PHOTO };

  it("reaches the studio catalogue and the frame page with its code, sizes and drawing", async () => {
    expect((await add(SAMPLE)).status).toBe(201);
    const shown = { code: "FG006-360S", description: "Gold inner line", material: "wood", finish: "Oiled oak", faceWidthMm: 38, depthMm: 20, stripUrl: PHOTO, drawingUrl: PHOTO };
    expect((await studio()).mouldings.find((m: { id: string }) => m.id === "mld-dark-walnut")).toMatchObject(shown);
    expect((await product("dark-walnut")).body).toMatchObject(shown);
  });

  it("can get its code and drawing later", async () => {
    expect((await change("mld-walnut-classic", { code: "W-1", drawing: PHOTO })).status).toBe(200);
    expect((await product("walnut-classic")).body).toMatchObject({ code: "W-1", drawingUrl: PHOTO });
  });

  it("never shares a code with another frame", async () => {
    await add(SAMPLE);
    expect((await add({ ...SAMPLE, name: "Other", code: "fg006-360s" })).status).toBe(409);
    expect((await change("mld-walnut-classic", { code: "FG006-360S" })).status).toBe(409);
    expect((await change("mld-dark-walnut", { code: "FG006-360S" })).status).toBe(200); // its own code
    expect((await add({ ...FRAME, name: "No Code" })).status).toBe(201);
    expect((await add({ ...FRAME, name: "No Code Two" })).status).toBe(201);
  });

  it("is only for frames, and the drawing must be a real photo", async () => {
    expect((await change("mat-ivory", { drawing: PHOTO })).status).toBe(400);
    expect((await change("mld-walnut-classic", { drawing: "https://example.com/a.png" })).status).toBe(400);
  });
});

describe("correcting the details of an item", () => {
  it("changes a frame from the first list, and prices the new width", async () => {
    const before = (await quote()).body.breakdown.mouldingPaisa;
    const details = { name: "Walnut Deluxe", hex: "#70402a", faceWidthMm: 60, finish: "Gloss walnut", style: "modern", description: "" };
    expect((await change("mld-walnut-classic", details)).status).toBe(200);

    const { body } = await product("walnut-classic");
    expect(body).toMatchObject({ name: "Walnut Deluxe", faceWidthMm: 60, depthMm: 20, finish: "Gloss walnut", style: "modern", description: "", swatch: { base: "#70402a" } });
    expect((await quote()).body.breakdown.mouldingPaisa).toBeGreaterThan(before);
  });

  it("keeps the other details when only one is changed", async () => {
    const { swatch, description } = (await product("walnut-classic")).body;
    await change("mld-walnut-classic", { name: "Walnut Deluxe", hex: swatch.base });
    expect((await product("walnut-classic")).body).toMatchObject({ swatch, description });
  });

  it("corrects an item the admin added", async () => {
    await add({ ...FRAME, name: "Royl Oak" });
    expect((await change("mld-royl-oak", { name: "Royal Oak" })).status).toBe(200);
    expect((await listItems()).find((item) => item.sku === "mld-royl-oak")).toMatchObject({ name: "Royal Oak", finish: "Oiled oak", pricePaisa: 40000 });
    expect((await add(FRAME)).status).toBe(409); // the name is in use now
  });

  it("changes the other kinds too", async () => {
    await change("mat-ivory", { name: "Cream", hex: "#FFF0D0" });
    await change("glz-clear", { name: "Plain glass", description: "3 mm" });
    await change("hw-wall-hook", { name: "Hook" });
    const { mats, glazing, hardware } = await studio();
    expect(mats[0]).toMatchObject({ name: "Cream", hex: "#fff0d0" });
    expect(glazing[0]).toMatchObject({ name: "Plain glass", description: "3 mm" });
    expect(hardware[0].name).toBe("Hook");
  });

  it("refuses wrong details and names already used", async () => {
    expect((await change("mld-walnut-classic", { name: "Black  matte" })).status).toBe(409);
    expect((await change("mld-walnut-classic", { name: "Walnut Classic" })).status).toBe(200); // its own name
    for (const body of [{ faceWidthMm: 900 }, { name: "" }, { sku: "mld-x" }, { kind: "mat" }, {}]) {
      expect((await change("mld-walnut-classic", body)).status).toBe(400);
    }
    expect((await change("mat-ivory", { faceWidthMm: 20 })).status).toBe(400);
  });
});

describe("the database tables", () => {
  it("can save and read every kind of item", async () => {
    const db = await createTestDatabase();
    const items: Item[] = [
      { ...(FRAME as Item), sku: "mld-royal-oak", active: true, description: "", photoUrl: "https://example.com/a.jpg", stripUrl: "https://example.com/s.jpg", drawingUrl: "https://example.com/d.jpg", code: "RO-1" },
      { kind: "mat", sku: "mat-sky", name: "Sky", active: true, pricePaisa: 100, hex: "#aaccee" },
      { kind: "glass", sku: "glz-museum", name: "Museum", active: true, pricePaisa: 100, description: "Clear" },
      { kind: "hanging", sku: "hw-heavy", name: "Heavy", active: false, pricePaisa: 100 },
      { kind: "picture", sku: "art-hills", name: "Hills", active: true, photoUrl: "https://example.com/b.jpg" },
    ];
    for (const item of items) {
      const { table, columns } = TABLES[item.kind];
      const row = toNewRow(item);
      const names = Object.keys(row);
      await db.query(`insert into ${table} (${names.join(", ")}) values (${names.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
      const { rows } = await db.query<Record<string, unknown>>(`select ${Object.values(columns).join(", ")} from ${table} where sku = $1`, [item.sku]);
      expect(fromRow(item.kind, rows[0])).toMatchObject(item);
    }
    // Visitors can read the pictures but never add one.
    await db.exec("set role anon");
    expect((await db.query("select sku from artworks")).rows).toHaveLength(1);
    await expect(db.query("insert into artworks (sku, name, photo_url) values ('art-x', 'x', 'x')")).rejects.toThrow(/row-level security/);
    await db.close();
  }, 60_000);
});
