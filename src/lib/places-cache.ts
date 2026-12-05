import "server-only";
import { cacheLife } from "next/cache";
import { searchPlaces, type PlaceResult } from "@/lib/places";

/** Mesma busca no mesmo texto reaproveita o resultado por 1 hora (custo do Places). */
export async function cachedSearchPlaces(query: string): Promise<PlaceResult[]> {
  "use cache";
  cacheLife("hours");
  return searchPlaces(query.toLowerCase());
}
