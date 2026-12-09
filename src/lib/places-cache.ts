import "server-only";
import { cacheLife } from "next/cache";
import { timed } from "@/lib/timing";
import { parseNear } from "@/lib/places/near";
import { getPlacesProvider, type NearbyCategory, type PlaceResult, type PlaceSource } from "@/lib/places";

export type SearchOutcome = { ok: true; results: PlaceResult[] } | { ok: false };

/**
 * Mesma busca reaproveita o resultado por 1 hora (custo do Places).
 * Erros não atravessam o `use cache` (classes próprias viram erro genérico),
 * então a falha volta como `{ ok: false }`.
 * `source` entra nos argumentos para o cache não misturar provedores ao trocar `PLACES_PROVIDER`;
 * `near` (ponto do celular, ~1 km) para não misturar cidades.
 */
export async function cachedSearchPlaces(
  query: string,
  source: PlaceSource | string,
  near: string | null = null,
): Promise<SearchOutcome> {
  "use cache";
  cacheLife("hours");
  try {
    // `near` chega já arredondado em texto ("lon,lat"), que é a chave do cache.
    return { ok: true, results: await getPlacesProvider({ PLACES_PROVIDER: source }).search(query, parseNear(near)) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}

/** Sugestões perto do destino, 1 hora em cache (mesma regra de erro da busca). */
export async function cachedSearchNearby(
  destination: string,
  category: NearbyCategory,
  source: PlaceSource | string,
): Promise<SearchOutcome> {
  "use cache";
  cacheLife("hours");
  try {
    const dest = destination.trim();
    if (dest.length < 2) return { ok: true, results: [] };
    const provider = getPlacesProvider({ PLACES_PROVIDER: source });
    return { ok: true, results: await timed("searchNearby", () => provider.nearby(dest, category)) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}
