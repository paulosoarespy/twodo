/** Nota no formato brasileiro com 1 casa: 4.5 → "4,5". */
export function formatRating(n: number): string {
  return n.toFixed(1).replace(".", ",");
}

/** "2026-12-05" → "05/12/2026". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);
}

/** Soma dias a uma data AAAA-MM-DD (sem fuso): ("2026-12-01", -1) → "2026-11-30". */
export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-05" → "Sábado, 5 de dezembro" (com o ano quando não é o de `today`). */
export function formatLongDate(iso: string, today: string): string {
  const sameYear = iso.slice(0, 4) === today.slice(0, 4);
  const text = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" as const }),
    timeZone: "UTC",
  }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
