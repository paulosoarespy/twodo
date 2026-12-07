import "server-only";
import {
  NEARBY_LIMIT,
  PlacesUnavailableError,
  type NearbyCategory,
  type PlaceResult,
  type PlacesProvider,
} from "./types";

export { PlacesUnavailableError };
export type { PlaceResult };

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.rating",
  "places.userRatingCount",
  "places.primaryTypeDisplayName",
  "places.photos",
  "places.googleMapsUri",
  "places.location",
].join(",");

type RawPlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  primaryTypeDisplayName?: { text?: string };
  photos?: { name?: string }[];
  googleMapsUri?: string;
  location?: { latitude?: number; longitude?: number };
};

export function photoUrl(photoName: string | null): string | null {
  return photoName ? `/api/places/photo?name=${encodeURIComponent(photoName)}` : null;
}

export function normalizePlace(raw: unknown): PlaceResult {
  const p = (raw ?? {}) as RawPlace;
  const photo_name = p.photos?.[0]?.name ?? null;
  return {
    source: "google",
    external_id: p.id ?? "",
    title: p.displayName?.text ?? "",
    image_url: photoUrl(photo_name),
    metadata: {
      address: p.formattedAddress ?? null,
      google_rating: p.rating ?? null,
      google_ratings_count: p.userRatingCount ?? null,
      category: p.primaryTypeDisplayName?.text ?? null,
      maps_url: p.googleMapsUri ?? null,
      lat: p.location?.latitude ?? null,
      lng: p.location?.longitude ?? null,
      photo_name,
    },
  };
}

export const googleProvider: PlacesProvider = {
  source: "google",
  search: (query) => searchPlaces(query),
  nearby: async (destination: string, category: NearbyCategory) =>
    (await searchPlaces(`${NEARBY_QUERY[category]} em ${destination}`)).slice(0, NEARBY_LIMIT),
};

const NEARBY_QUERY: Record<NearbyCategory, string> = { restaurant: "restaurantes", hotel: "hotéis" };

function apiKey(): string {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new PlacesUnavailableError("GOOGLE_PLACES_API_KEY ausente");
  return key;
}

export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const key = apiKey();
  let res: Response;
  try {
    res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery: query,
        languageCode: "pt-BR",
        regionCode: "BR",
        pageSize: 10,
      }),
    });
  } catch (err) {
    throw new PlacesUnavailableError(`rede: ${String(err)}`);
  }
  if (!res.ok) throw new PlacesUnavailableError(`status ${res.status}`);
  const body = (await res.json()) as { places?: unknown[] };
  return (body.places ?? []).map(normalizePlace).filter((p) => p.external_id && p.title);
}

export { PHOTO_NAME_RE } from "@/lib/place-input";

/** Busca a imagem da foto no Google (server-only). */
export async function fetchPlacePhoto(name: string): Promise<Response> {
  const key = apiKey();
  try {
    return await fetch(
      `https://places.googleapis.com/v1/${name}/media?maxWidthPx=800&key=${encodeURIComponent(key)}`,
    );
  } catch (err) {
    throw new PlacesUnavailableError(`rede: ${String(err)}`);
  }
}
