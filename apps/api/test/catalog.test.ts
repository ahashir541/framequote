import { readFileSync } from "node:fs";
import type { FrameProduct, ProductListResponse, StudioMaterialsResponse } from "@framequote/types";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { productRows } from "../src/catalog/seed-data.js";
import type { CatalogSource } from "../src/catalog/source.js";

const app = createApp(); // uses the stub seed data
const activeCount = productRows.filter((row) => row.active).length;

describe("GET /api/v1/catalog/products", () => {
  it("returns the first page of active products with filter options", async () => {
    const res = await request(app).get("/api/v1/catalog/products");
    const body = res.body as ProductListResponse;

    expect(res.status).toBe(200);
    expect(body.total).toBe(activeCount);
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(12);
    expect(body.items.length).toBe(Math.min(12, activeCount));
    expect(body.filterOptions.sizes.map((size) => size.id)).toContain("12x16");
  });

  it("never returns inactive products", async () => {
    const res = await request(app).get("/api/v1/catalog/products?pageSize=48");
    const slugs = (res.body as ProductListResponse).items.map((item) => item.slug);
    expect(slugs).not.toContain("old-teak");
  });

  it("never sends wholesale prices or moulding cost", async () => {
    const res = await request(app).get("/api/v1/catalog/products?pageSize=48");
    expect(res.text).not.toMatch(/wholesale/i);
    expect(res.text).not.toContain("pricePerFtPaisa");
  });

  it("filters by style, material, colour and size together", async () => {
    const res = await request(app).get("/api/v1/catalog/products?material=wood&colour=gold&size=12x16");
    const items = (res.body as ProductListResponse).items;
    expect(items.map((item) => item.slug)).toEqual(["shalimar-ornate"]);
  });

  it("sorts by price low to high and high to low", async () => {
    const low = await request(app).get("/api/v1/catalog/products?sort=price-asc&pageSize=48");
    const high = await request(app).get("/api/v1/catalog/products?sort=price-desc&pageSize=48");
    const lowPrices = (low.body as ProductListResponse).items.map((item) => item.fromPricePaisa);
    const highPrices = (high.body as ProductListResponse).items.map((item) => item.fromPricePaisa);

    expect(lowPrices).toEqual([...lowPrices].sort((a, b) => a - b));
    expect(highPrices).toEqual([...lowPrices].reverse());
  });

  it("sorts newest first", async () => {
    const res = await request(app).get("/api/v1/catalog/products?sort=newest&pageSize=48");
    const dates = (res.body as ProductListResponse).items.map((item) => item.addedOn);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("splits results into pages", async () => {
    const first = (await request(app).get("/api/v1/catalog/products?pageSize=5&page=1")).body as ProductListResponse;
    const second = (await request(app).get("/api/v1/catalog/products?pageSize=5&page=2")).body as ProductListResponse;

    expect(first.items).toHaveLength(5);
    expect(first.totalPages).toBe(Math.ceil(activeCount / 5));
    expect(second.items[0].slug).not.toBe(first.items[0].slug);
  });

  it.each([
    ["an unknown style", "style=spaceship"],
    ["a badly written size", "size=big"],
    ["page 0", "page=0"],
    ["a page size over 48", "pageSize=500"],
    ["an unknown parameter", "price=1"],
  ])("returns 400 for %s", async (_name, query) => {
    const res = await request(app).get(`/api/v1/catalog/products?${query}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid request");
    expect(res.body.issues.length).toBeGreaterThan(0);
  });
});

describe("GET /api/v1/catalog/products/:slug", () => {
  it("returns one product with its sizes and price breaks", async () => {
    const res = await request(app).get("/api/v1/catalog/products/golden-crystal");
    const product = res.body as FrameProduct;

    expect(res.status).toBe(200);
    expect(product.name).toBe("Golden Crystal");
    expect(product.sizes.length).toBeGreaterThan(0);
    expect(product.fromPricePaisa).toBe(Math.min(...product.sizes.map((size) => size.pricePaisa)));
    expect(res.text).not.toMatch(/wholesale/i);
  });

  it("returns 404 for an unknown or inactive product", async () => {
    expect((await request(app).get("/api/v1/catalog/products/not-a-frame")).status).toBe(404);
    expect((await request(app).get("/api/v1/catalog/products/old-teak")).status).toBe(404);
  });

  it("returns 400 for a slug with bad characters", async () => {
    const res = await request(app).get("/api/v1/catalog/products/Bad_Slug!");
    expect(res.status).toBe(400);
  });
});

describe("GET /api/v1/studio/materials", () => {
  it("returns active mouldings, mats, glazing and hardware", async () => {
    const res = await request(app).get("/api/v1/studio/materials");
    const body = res.body as StudioMaterialsResponse;

    expect(res.status).toBe(200);
    expect(body.mouldings).toHaveLength(activeCount);
    expect(body.mats.length).toBe(4);
    expect(body.glazing.map((item) => item.id)).toContain("glz-anti-glare");
    expect(body.hardware.map((item) => item.id)).not.toContain("hw-security"); // inactive
  });

  it("does not send the active flag or wholesale prices", async () => {
    const res = await request(app).get("/api/v1/studio/materials");
    expect(res.text).not.toContain('"active"');
    expect(res.text).not.toMatch(/wholesale/i);
  });
});

describe("when the data source fails", () => {
  it("returns 500 without leaking the error message", async () => {
    const brokenSource: CatalogSource = {
      listProducts: async () => {
        throw new Error("database password is wrong");
      },
      listMats: async () => [],
      listGlazing: async () => [],
      listHardware: async () => [],
    };
    const originalError = console.error;
    console.error = () => {}; // keep the test output clean
    const res = await request(createApp({ catalogSource: brokenSource })).get("/api/v1/catalog/products");
    console.error = originalError;

    expect(res.status).toBe(500);
    expect(res.text).not.toContain("password");
  });
});

describe("quantity discounts", () => {
  it("are the same as the retail tiers in supabase/seed.sql", () => {
    const sql = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
    // Finds rows like ('retail', null, 5, 5) and reads the last two numbers.
    const tiers = [...sql.matchAll(/\('retail', null, (\d+), (\d+)\)/g)].map((row) => ({
      minQty: Number(row[1]),
      discountPercent: Number(row[2]),
    }));

    expect(tiers.length).toBeGreaterThan(0);
    for (const row of productRows) {
      expect(row.quantityBreaks).toEqual([{ minQty: 1, discountPercent: 0 }, ...tiers]);
    }
  });
});
