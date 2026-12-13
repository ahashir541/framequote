import request from "supertest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { MemoryOrderStore } from "../src/orders/memory-store.js";
import { MemoryPriceStore } from "../src/prices/store.js";

beforeEach(() => {
  vi.stubEnv("ADMIN_EMAIL", "Admin@example.com");
  vi.stubEnv("ADMIN_KEY", "right-password");
});
afterEach(() => vi.unstubAllEnvs());

const login = async (headers: Record<string, string>) => {
  const app = createApp({ prices: new MemoryPriceStore(), orders: new MemoryOrderStore() });
  return (await request(app).get("/api/v1/admin/orders").set(headers)).status;
};

it("needs the right email and the right password", async () => {
  expect(await login({ "x-admin-email": "admin@example.com", "x-admin-key": "right-password" })).toBe(200);
  expect(await login({ "x-admin-email": "other@example.com", "x-admin-key": "right-password" })).toBe(401);
  expect(await login({ "x-admin-email": "admin@example.com", "x-admin-key": "wrong" })).toBe(401);
  expect(await login({ "x-admin-key": "right-password" })).toBe(401);
  expect(await login({})).toBe(401);
});

it("checks only the password when no email is set", async () => {
  vi.stubEnv("ADMIN_EMAIL", "");
  expect(await login({ "x-admin-key": "right-password" })).toBe(200);
  expect(await login({ "x-admin-key": "wrong" })).toBe(401);
});
