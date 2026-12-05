/** Nota no formato brasileiro com 1 casa: 4.5 → "4,5". */
export function formatRating(n: number): string {
  return n.toFixed(1).replace(".", ",");
}

/** "2026-12-05" → "05/12/2026". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}
