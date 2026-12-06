import "server-only";
import { cacheLife } from "next/cache";
import { getPlacesProvider, type PlaceResult, type PlaceSource } from "@/lib/places";

export type SearchOutcome = { ok: true; results: PlaceResult[] } | { ok: false };

/**
 * Mesma busca reaproveita o resultado por 1 hora (custo do Places).
 * Erros não atravessam o `use cache` (classes próprias viram erro genérico),
 * então a falha volta como `{ ok: false }`.
 * `source` entra nos argumentos para o cache não misturar provedores ao trocar `PLACES_PROVIDER`.
 */
export async function cachedSearchPlaces(
  query: string,
  source: PlaceSource | string,
): Promise<SearchOutcome> {
  "use cache";
  cacheLife("hours");
  try {
    return { ok: true, results: await getPlacesProvider({ PLACES_PROVIDER: source }).search(query) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}
