import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import type { LoadPricingData } from "../src/pricing-data.js";
import { createQuoteToken, verifyQuoteToken } from "../src/quote-token.js";

// Stub instead of Supabase, using the same numbers as supabase/seed.sql.
const load: LoadPricingData = async (ids) =>
  ids.mouldingSku !== "MLD-GCR-38"
    ? null
    : {
        materials: {
          moulding: { faceWidthMm: 38, pricePerFtPaisa: 18000 },
          mat: ids.matSku ? { pricePerSqftPaisa: 6000 } : undefined,
          glazing: ids.glazingSku ? { pricePerSqftPaisa: 8000 } : undefined,
        },
        rules: { id: 1, wasteFactor: 0.1, minPricePaisa: 100000, labourBands: [{ maxUi: 1000, paisa: 120000 }] },
        tiers: [{ kind: "retail", tier: null, minQty: 5, discountPct: 5 }],
      };

const app = createApp({ loadPricing: load });
const valid = { mouldingSku: "MLD-GCR-38", matSku: "MAT-OFW", glazingSku: "GLZ-CLR", widthMm: 762, heightMm: 1067, matBorderMm: 51, matLayers: 1, qty: 2 };

beforeAll(() => {
  process.env.QUOTE_TOKEN_SECRET = "test-secret";
});

describe("POST /api/v1/pricing/quote", () => {
  it("returns a breakdown and a signed token", async () => {
    const res = await request(app).post("/api/v1/pricing/quote").send(valid);
    expect(res.status).toBe(200);
    expect(res.body.breakdown.totalPaisa).toBe(res.body.breakdown.unitPricePaisa * 2);
    expect(verifyQuoteToken(res.body.quoteToken)).toMatchObject({ priceRuleId: 1 });
  });
  it("rejects a client-sent price", async () => {
    const res = await request(app).post("/api/v1/pricing/quote").send({ ...valid, price: 1 });
    expect(res.status).toBe(400);
  });
  it("rejects zero and negative sizes", async () => {
    expect((await request(app).post("/api/v1/pricing/quote").send({ ...valid, widthMm: 0 })).status).toBe(400);
    expect((await request(app).post("/api/v1/pricing/quote").send({ ...valid, heightMm: -5 })).status).toBe(400);
  });
  it("returns 404 for an unknown moulding", async () => {
    const res = await request(app).post("/api/v1/pricing/quote").send({ ...valid, mouldingSku: "NOPE" });
    expect(res.status).toBe(404);
  });
  it("returns 400 when a mat is requested without a mat sku", async () => {
    const { matSku: _, ...noMat } = valid;
    const res = await request(app).post("/api/v1/pricing/quote").send(noMat);
    expect(res.status).toBe(400);
  });
});

describe("quote token", () => {
  it("rejects a tampered token", () => {
    const { token } = createQuoteToken({ total: 100 });
    const [body, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ total: 1, exp: Date.now() + 1e6 })).toString("base64url");
    expect(verifyQuoteToken(`${forged}.${sig}`)).toBeNull();
    expect(verifyQuoteToken(`${body}.${sig}`)).not.toBeNull();
  });
  it("expires after 30 minutes", () => {
    const { token } = createQuoteToken({ total: 100 }, 0);
    expect(verifyQuoteToken(token, 29 * 60 * 1000)).not.toBeNull();
    expect(verifyQuoteToken(token, 31 * 60 * 1000)).toBeNull();
  });
});
