import type { Near } from "./near";

/** Contrato comum dos provedores de busca de lugares (sem server-only: tipos usados no cliente). */
export type PlaceSource = "google" | "geoapify";

export type PlaceResult = {
  source: PlaceSource;
  external_id: string;
  title: string;
  image_url: string | null;
  metadata: {
    address: string | null;
    google_rating: number | null;
    google_ratings_count: number | null;
    category: string | null;
    maps_url: string | null;
    lat: number | null;
    lng: number | null;
    photo_name: string | null;
  };
};

export type NearbyCategory = "restaurant" | "hotel";

/** Máximo de sugestões perto do destino. */
export const NEARBY_LIMIT = 8;

export interface PlacesProvider {
  source: PlaceSource;
  /** `near`: ponto do celular; sem ele, o provedor usa a reserva (`PLACES_BIAS` no Geoapify). */
  search(query: string, near?: Near | null): Promise<PlaceResult[]>;
  /** Lugares perto do destino (texto livre, ex.: "Lisboa"). Destino não encontrado: []. */
  nearby(destination: string, category: NearbyCategory): Promise<PlaceResult[]>;
}

export class PlacesUnavailableError extends Error {
  name = "PlacesUnavailableError";
}
