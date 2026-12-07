/** Sorteia um item; com 2 ou mais, nunca devolve o `excludeId` (o sorteado anterior). */
export function pickRandom<T extends { id: string }>(
  items: T[],
  excludeId: string | null,
  rand: () => number = Math.random,
): T | null {
  if (items.length === 0) return null;
  if (items.length === 1) return items[0];
  const pool = excludeId ? items.filter((i) => i.id !== excludeId) : items;
  const list = pool.length ? pool : items;
  return list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
}
