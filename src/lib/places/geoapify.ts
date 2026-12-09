import "server-only";
import {
  NEARBY_LIMIT,
  PlacesUnavailableError,
  type NearbyCategory,
  type PlaceResult,
  type PlacesProvider,
} from "./types";
import type { Near } from "./near";

type RawGeoapify = {
  place_id?: string;
  name?: string;
  formatted?: string;
  lat?: number;
  lon?: number;
  category?: string;
  categories?: string[];
};

const CATEGORY_LABELS: Record<string, string> = {
  "catering.cafe": "Café",
  "catering.bar": "Bar",
  "catering.pub": "Bar",
  "catering.fast_food": "Lanchonete",
  "catering.ice_cream": "Sorveteria",
  "catering.restaurant": "Restaurante",
  "accommodation.hotel": "Hotel",
};

function categoryLabel(p: RawGeoapify): string | null {
  // A API manda `category` às vezes como "a;b" (vários valores juntos).
  const all = [p.category, ...(p.categories ?? [])]
    .filter((c): c is string => typeof c === "string")
    .flatMap((c) => c.split(";"))
    .map((c) => c.trim());
  for (const c of all) {
    const key = Object.keys(CATEGORY_LABELS).find((k) => c === k || c.startsWith(`${k}.`));
    if (key) return CATEGORY_LABELS[key];
  }
  return all.some((c) => c.startsWith("catering.")) ? "Restaurante" : null;
}

export function normalizeGeoapify(raw: unknown): PlaceResult | null {
  const p = (raw ?? {}) as RawGeoapify;
  if (!p.place_id || !p.name?.trim()) return null;
  const lat = typeof p.lat === "number" ? p.lat : null;
  const lng = typeof p.lon === "number" ? p.lon : null;
  return {
    source: "geoapify",
    external_id: p.place_id,
    title: p.name.trim(),
    image_url: null,
    metadata: {
      address: p.formatted ?? null,
      google_rating: null,
      google_ratings_count: null,
      category: categoryLabel(p),
      maps_url:
        lat !== null && lng !== null
          ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
          : null,
      lat,
      lng,
      photo_name: null,
    },
  };
}

async function search(query: string, near?: Near | null): Promise<PlaceResult[]> {
  const key = process.env.GEOAPIFY_API_KEY;
  if (!key) throw new PlacesUnavailableError("GEOAPIFY_API_KEY ausente");

  const params = new URLSearchParams({
    text: query,
    lang: "pt",
    limit: "10",
    filter: "countrycode:br",
    format: "json",
    apiKey: key,
  });
  const bias = near ? `${near.lon},${near.lat}` : process.env.PLACES_BIAS?.trim();
  if (bias) params.set("bias", `proximity:${bias}`);

  let res: Response;
  try {
    res = await fetch(`https://api.geoapify.com/v1/geocode/search?${params}`);
  } catch (err) {
    throw new PlacesUnavailableError(`rede: ${String(err)}`);
  }
  if (!res.ok) throw new PlacesUnavailableError(`status ${res.status}`);
  const body = (await res.json()) as { results?: unknown[] };
  return (body.results ?? [])
    .map(normalizeGeoapify)
    .filter((p): p is PlaceResult => p !== null);
}

const NEARBY_CATEGORIES: Record<NearbyCategory, string> = {
  restaurant: "catering.restaurant",
  hotel: "accommodation.hotel",
};
const NEARBY_RADIUS_M = 5000;

async function getJson(url: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new PlacesUnavailableError(`rede: ${String(err)}`);
  }
  if (!res.ok) throw new PlacesUnavailableError(`status ${res.status}`);
  return res.json();
}

type Point = { lat?: number; lon?: number } | undefined;

/** Geocode do destino guardado por 1 hora na instância: restaurantes e hotéis do mesmo destino geocodificam uma vez. */
const GEOCODE_TTL_MS = 60 * 60 * 1000;
const geocodeCache = new Map<string, { at: number; point: Promise<Point> }>();

/** Só para testes: cada teste começa sem geocode guardado. */
export function clearGeocodeCache(): void {
  geocodeCache.clear();
}

function geocode(destination: string, key: string): Promise<Point> {
  const norm = destination.trim().toLowerCase().replace(/\s+/g, " ");
  const hit = geocodeCache.get(norm);
  if (hit && Date.now() - hit.at < GEOCODE_TTL_MS) return hit.point;
  // Sem filtro de país: viagem pode ser fora do Brasil.
  const point = getJson(
    `https://api.geoapify.com/v1/geocode/search?${new URLSearchParams({
      text: destination.trim(),
      limit: "1",
      lang: "pt",
      format: "json",
      apiKey: key,
    })}`,
  ).then((geo) => (geo as { results?: Point[] }).results?.[0]);
  // Falha não fica em cache.
  point.catch(() => geocodeCache.delete(norm));
  geocodeCache.set(norm, { at: Date.now(), point });
  return point;
}

async function nearby(destination: string, category: NearbyCategory): Promise<PlaceResult[]> {
  const key = process.env.GEOAPIFY_API_KEY;
  if (!key) throw new PlacesUnavailableError("GEOAPIFY_API_KEY ausente");

  const point = await geocode(destination, key);
  if (typeof point?.lat !== "number" || typeof point?.lon !== "number") return [];

  const body = (await getJson(
    `https://api.geoapify.com/v2/places?${new URLSearchParams({
      categories: NEARBY_CATEGORIES[category],
      filter: `circle:${point.lon},${point.lat},${NEARBY_RADIUS_M}`,
      bias: `proximity:${point.lon},${point.lat}`,
      limit: String(NEARBY_LIMIT),
      lang: "pt",
      apiKey: key,
    })}`,
  )) as { features?: { properties?: unknown }[] };
  return (body.features ?? [])
    .map((f) => normalizeGeoapify(f.properties))
    .filter((p): p is PlaceResult => p !== null)
    .slice(0, NEARBY_LIMIT);
}

export const geoapifyProvider: PlacesProvider = { source: "geoapify", search, nearby };
