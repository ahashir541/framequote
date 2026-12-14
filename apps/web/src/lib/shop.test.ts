import { expect, it } from "vitest";
import { shopApi, shopInPath, shopPage } from "./shop";

it("finds the shop in an address", () => {
  expect(shopInPath("/s/ali-frames/studio")).toBe("ali-frames");
  expect(shopInPath("/s/ali-frames")).toBe("ali-frames");
  expect(shopInPath("/studio")).toBeUndefined();
  expect(shopInPath("/start")).toBeUndefined();
});

it("keeps links and API calls inside the shop", () => {
  expect(shopPage("ali-frames", "/")).toBe("/s/ali-frames");
  expect(shopPage("ali-frames", "/track?code=FQ-1001")).toBe("/s/ali-frames/track?code=FQ-1001");
  expect(shopPage(undefined, "/track")).toBe("/track");
  expect(shopApi("ali-frames", "/orders")).toBe("/shops/ali-frames/orders");
  expect(shopApi(undefined, "/orders")).toBe("/orders");
});
