/** Ponto de onde o casal está buscando (lon, lat), sem `server-only`: o cliente também monta. */
export type Near = { lon: number; lat: number };

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * `"<lon>,<lat>"` → ponto arredondado a 2 casas (~1 km), para não guardar a posição exata
 * e para a mesma busca na mesma região cair no mesmo cache. Inválido: `null`.
 */
export function parseNear(raw: string | null | undefined): Near | null {
  if (!raw) return null;
  const parts = raw.trim().split(",");
  if (parts.length !== 2) return null;
  const [lon, lat] = parts.map((p) => Number(p.trim()));
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return null;
  return { lon: round2(lon), lat: round2(lat) };
}

export function formatNear(near: Near): string {
  return `${near.lon},${near.lat}`;
}
