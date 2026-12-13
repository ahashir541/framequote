import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { ARTWORKS, artBackground, artUrl } from "./artworks";

test("every painting has a dummy drawing under it", () => {
  for (const art of ARTWORKS) {
    const dummy = artBackground(artUrl(art.id)).match(/\/art\/dummy\/\d+\.svg/)?.[0];
    expect(dummy).toBeDefined();
    expect(existsSync(fileURLToPath(new URL(`../../public${dummy}`, import.meta.url)))).toBe(true);
  }
});

test("a customer's own picture gets no dummy drawing", () => {
  expect(artBackground("blob:http://localhost/123")).not.toContain("dummy");
});
