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

export interface PlacesProvider {
  source: PlaceSource;
  search(query: string): Promise<PlaceResult[]>;
}

export class PlacesUnavailableError extends Error {
  name = "PlacesUnavailableError";
}
