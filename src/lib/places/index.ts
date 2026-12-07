import "server-only";
import { geoapifyProvider } from "./geoapify";
import { googleProvider } from "./google";
import { timed } from "@/lib/timing";
import { PlacesUnavailableError, type NearbyCategory, type PlaceResult, type PlacesProvider } from "./types";

export { PlacesUnavailableError };
export type { PlaceResult, PlacesProvider };
export type { NearbyCategory, PlaceSource } from "./types";
export { fetchPlacePhoto, PHOTO_NAME_RE } from "./google";

type Env = Record<string, string | undefined>;

/** `PLACES_PROVIDER`: `geoapify` (padrão) ou `google`. Outro valor: busca sempre indisponível. */
export function getPlacesProvider(env: Env = process.env): PlacesProvider {
  const name = env.PLACES_PROVIDER?.trim() || "geoapify";
  if (name === "geoapify") return geoapifyProvider;
  if (name === "google") return googleProvider;
  return {
    source: "geoapify",
    search: async () => {
      throw new PlacesUnavailableError(`PLACES_PROVIDER inválido: ${name}`);
    },
    nearby: async () => {
      throw new PlacesUnavailableError(`PLACES_PROVIDER inválido: ${name}`);
    },
  };
}

export function searchPlaces(query: string): Promise<PlaceResult[]> {
  return getPlacesProvider().search(query);
}

/** Lugares perto do destino. Destino com menos de 2 caracteres: [] sem ir à rede. */
export function searchNearby(
  destination: string,
  category: NearbyCategory,
  env: Env = process.env,
): Promise<PlaceResult[]> {
  const dest = destination.trim();
  if (dest.length < 2) return Promise.resolve([]);
  return timed("searchNearby", () => getPlacesProvider(env).nearby(dest, category));
}

/** Crédito exigido pelo provedor ativo (Geoapify usa dados do OpenStreetMap). */
export function placesAttribution(env: Env = process.env): string | null {
  return getPlacesProvider(env).source === "geoapify" ? "Dados © OpenStreetMap" : null;
}
