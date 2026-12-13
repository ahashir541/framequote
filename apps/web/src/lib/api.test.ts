import { afterEach, describe, expect, it, vi } from "vitest";
import { mockCatalog } from "../test/mock-catalog";
import { ApiError, getProduct, getProducts } from "./api";

// We replace the global fetch with a fake, so these tests do not need the API running.
function fakeFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getProducts", () => {
  it("sends the filters to the API as a query string", async () => {
    const fetchMock = fakeFetch(200, { items: mockCatalog, page: 1, pageSize: 12, total: mockCatalog.length, totalPages: 1 });

    const result = await getProducts({ colour: "gold", sort: "price-asc", page: 1 });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/api/v1/catalog/products?colour=gold&sort=price-asc",
      { cache: "no-store" },
    );
    expect(result.items).toHaveLength(mockCatalog.length);
  });

  it("throws an ApiError when the API fails", async () => {
    fakeFetch(500, { error: "Something went wrong" });
    await expect(getProducts({ sort: "featured", page: 1 })).rejects.toBeInstanceOf(ApiError);
  });
});

describe("getProduct", () => {
  it("returns the product", async () => {
    fakeFetch(200, mockCatalog[0]);
    expect((await getProduct("golden-crystal"))?.name).toBe("Golden Crystal");
  });

  it("returns null for a product that does not exist", async () => {
    fakeFetch(404, { error: "Product not found" });
    expect(await getProduct("not-a-frame")).toBeNull();
  });

  it("still throws for a server error, so the error page shows", async () => {
    fakeFetch(500, { error: "Something went wrong" });
    await expect(getProduct("golden-crystal")).rejects.toBeInstanceOf(ApiError);
  });
});
