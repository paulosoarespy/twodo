import "server-only";
import { cacheLife } from "next/cache";
import { searchPlaces, type PlaceResult } from "@/lib/places";

export type SearchOutcome = { ok: true; results: PlaceResult[] } | { ok: false };

/**
 * Mesma busca reaproveita o resultado por 1 hora (custo do Places).
 * Erros não atravessam o `use cache` (classes próprias viram erro genérico),
 * então a falha volta como `{ ok: false }`.
 */
export async function cachedSearchPlaces(query: string): Promise<SearchOutcome> {
  "use cache";
  cacheLife("hours");
  try {
    return { ok: true, results: await searchPlaces(query) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}
