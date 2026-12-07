import type { MovieResult } from "./movie-types";

/** Hash FNV-1a: escolha estável por seed. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Um candidato fora do espaço e com pôster; o mesmo seed devolve o mesmo filme. */
export function pickRecommendation(
  candidates: MovieResult[],
  exclude: Set<string>,
  seed: string,
): MovieResult | null {
  const pool = candidates.filter((c) => c.image_url && !exclude.has(c.external_id));
  if (pool.length === 0) return null;
  return pool[hash(seed) % pool.length];
}
