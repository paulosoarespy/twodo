import { describe, expect, it, vi } from "vitest";

import { getPlacesProvider } from "./index";
import { PlacesUnavailableError } from "./types";

describe("getPlacesProvider", () => {
  it("sem variável usa geoapify", () => {
    expect(getPlacesProvider({}).source).toBe("geoapify");
  });

  it("geoapify explícito", () => {
    expect(getPlacesProvider({ PLACES_PROVIDER: "geoapify" }).source).toBe("geoapify");
  });

  it("google explícito", () => {
    expect(getPlacesProvider({ PLACES_PROVIDER: "google" }).source).toBe("google");
  });

  it("valor inválido sempre falha com PlacesUnavailableError", async () => {
    await expect(getPlacesProvider({ PLACES_PROVIDER: "bing" }).search("pizza")).rejects.toBeInstanceOf(
      PlacesUnavailableError,
    );
  });
});
