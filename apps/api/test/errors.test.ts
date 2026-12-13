import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("bad request bodies", () => {
  it("returns 400 when the body is not valid JSON", async () => {
    const res = await request(app).post("/api/v1/health").set("content-type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Request body is not valid JSON" });
  });

  it("returns 413 when the body is over the 1 MB limit", async () => {
    const res = await request(app).post("/api/v1/health").send({ text: "a".repeat(1_100_000) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: "Request body is too large" });
  });
});
