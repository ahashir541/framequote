import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { AiUnavailable, askGateway, type AskAi } from "../src/ai/gateway.js";
import { aiRouter } from "../src/ai/routes.js";
import { seedCatalogSource } from "../src/catalog/source.js";

// A fake AI: these tests never call the real service.
const appWith = (askAi: AskAi) => express().use(express.json({ limit: "1mb" })).use(aiRouter(seedCatalogSource, askAi));
const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const answer = (suggestions: unknown) => async () => JSON.stringify({ suggestions });

describe("AI frame advice", () => {
  it("returns the AI's suggestions", async () => {
    const res = await request(appWith(answer([{ mouldingId: "mld-golden-crystal", matId: null, reason: "Warm gold suits it." }])))
      .post("/ai/frame-advice")
      .send({ image, wallHex: "#ffffff" });
    expect(res.status).toBe(200);
    expect(res.body.suggestions).toEqual([{ mouldingId: "mld-golden-crystal", matId: null, reason: "Warm gold suits it." }]);
  });

  it("drops frames and mats the shop does not have", async () => {
    const res = await request(
      appWith(answer([
        { mouldingId: "made-up", matId: null, reason: "x" },
        { mouldingId: "mld-golden-crystal", matId: "made-up-mat", reason: "y" },
      ])),
    ).post("/ai/frame-advice").send({ image });
    expect(res.body.suggestions).toEqual([{ mouldingId: "mld-golden-crystal", matId: null, reason: "y" }]);
  });

  it("reads an answer inside ```json marks", async () => {
    const fenced = '```json\n{"suggestions":[{"mouldingId":"mld-golden-crystal","matId":null,"reason":"ok"}]}\n```';
    const res = await request(appWith(async () => fenced)).post("/ai/frame-advice").send({ image });
    expect(res.status).toBe(200);
  });

  it("returns 503 when the AI fails", async () => {
    const res = await request(appWith(async () => { throw new Error("timeout"); })).post("/ai/frame-advice").send({ image });
    expect(res.status).toBe(503);
  });

  it("returns 503 with a clear message when there is no key", async () => {
    delete process.env.AI_GATEWAY_API_KEY;
    const res = await request(appWith(askGateway)).post("/ai/frame-advice").send({ image });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe(new AiUnavailable("AI advice is not set up on this server.").message);
  });

  it("rejects a picture that is too big", async () => {
    const big = `data:image/jpeg;base64,${"A".repeat(700_001)}`;
    const res = await request(appWith(answer([]))).post("/ai/frame-advice").send({ image: big });
    expect(res.status).toBe(400);
  });

  it("stops after 10 requests in an hour", async () => {
    const app = appWith(answer([{ mouldingId: "mld-golden-crystal", matId: null, reason: "ok" }]));
    for (let i = 0; i < 10; i++) await request(app).post("/ai/frame-advice").send({ image });
    expect((await request(app).post("/ai/frame-advice").send({ image })).status).toBe(429);
  });
});
