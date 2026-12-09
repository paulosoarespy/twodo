import { describe, expect, it } from "vitest";
import { formatNear, parseNear } from "./near";

describe("parseNear", () => {
  it("aceita lon,lat e arredonda a 2 casas (~1 km)", () => {
    expect(parseNear("-47.9319,-19.7483")).toEqual({ lon: -47.93, lat: -19.75 });
    expect(parseNear(" -47.9,-19.7 ")).toEqual({ lon: -47.9, lat: -19.7 });
  });
  it.each([null, "", "abc", "200,10", "10,-91", "1,2,3", "NaN,1", "Infinity,1"])("recusa %s", (raw) => {
    expect(parseNear(raw)).toBeNull();
  });
  it("formatNear volta ao texto usado como chave de cache", () => {
    expect(formatNear({ lon: -47.93, lat: -19.75 })).toBe("-47.93,-19.75");
  });
});
