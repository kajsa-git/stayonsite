import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAreaGeocodeQueries, geocodeArea } from "./public-property";

const cacheGet = vi.hoisted(() => vi.fn());
vi.mock("./cloudflare-sqlite", () => ({
  workerStorage: () => ({ kv: { get: cacheGet } }),
}));

describe("geocodeArea", () => {
  beforeEach(() => {
    cacheGet.mockReset();
  });

  it.each([
    ["531 32", null],
    ["53132", "SE"],
    ["531 32", "Sverige"],
  ])("uses Limtorget for %s (%s) before the cached point in Vänern", async (postal, country) => {
    cacheGet.mockReturnValue({ lat: 58.5326598, lng: 13.1717754 });
    expect(await geocodeArea(postal, "Lidköping", country)).toEqual({ lat: 58.503, lng: 13.166 });
    expect(cacheGet).not.toHaveBeenCalled();
  });

  it.each([
    ["531 31", "Lidköping", "Sverige"],
    ["53132", "Franklin", "USA"],
  ])("still looks up other postal areas such as %s in %s", async (postal, city, country) => {
    const point = { lat: 1, lng: 2 };
    cacheGet.mockReturnValue(point);
    expect(await geocodeArea(postal, city, country)).toEqual(point);
    expect(cacheGet).toHaveBeenCalledOnce();
  });
});

describe("buildAreaGeocodeQueries", () => {
  it("prioritizes the Swedish postal area over an ambiguous city name", () => {
    expect(buildAreaGeocodeQueries("610 31", "Vikbolandet", "Sverige")).toEqual([
      "postalcode=610%2031&country=Sweden",
      "postalcode=610%2031&city=Vikbolandet&country=Sweden",
      "city=Vikbolandet&country=Sweden",
    ]);
  });

  it("normalizes Swedish postal codes without spaces", () => {
    expect(buildAreaGeocodeQueries("61031", null, "SE")).toEqual([
      "postalcode=610%2031&country=Sweden",
    ]);
  });

  it("falls back to city when a postal code is missing", () => {
    expect(buildAreaGeocodeQueries(null, "Norrköping", "Sverige")).toEqual([
      "city=Norrk%C3%B6ping&country=Sweden",
    ]);
  });
});
