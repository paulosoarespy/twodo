export type Criteria = {
  ambiente: number;
  comida: number;
  atendimento: number;
  consistencia?: number;
};

export const CRITERIA_LABELS = {
  ambiente: "Ambiente",
  comida: "Comida",
  atendimento: "Atendimento",
  consistencia: "Consistência",
} as const;

export const CONSISTENCY_MIN_VISITS = 3;

/** Média dos critérios; consistência só conta a partir de 3 visitas. */
export function memberScore(c: Criteria, visitCount: number): number {
  const values = [c.ambiente, c.comida, c.atendimento];
  if (c.consistencia != null && visitCount >= CONSISTENCY_MIN_VISITS) values.push(c.consistencia);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Média das notas dos membros que avaliaram; `null` se ninguém avaliou. */
export function spaceScore(ratings: { criteria: Criteria }[], visitCount: number): number | null {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((acc, r) => acc + memberScore(r.criteria, visitCount), 0);
  return sum / ratings.length;
}

/** 4.25 → "4,3". */
export function formatScore(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1).replace(".", ",");
}

export function ratingErrorMessage(err: { message: string }, kind: string = "restaurant"): string {
  if (err.message.includes("item_not_done"))
    return kind === "movie"
      ? "Marque como assistido antes de avaliar"
      : kind === "experience"
        ? "Marque como feito antes de avaliar"
        : "Registre uma visita antes de avaliar";
  if (err.message.includes("consistency_locked")) return "Consistência libera depois de 3 visitas";
  return "Algo deu errado. Tente de novo.";
}

/** A avaliação que estou salvando destrava a do outro? (nota às cegas) */
export function wasRevealed(before: { mine: boolean; others: number }): boolean {
  return !before.mine && before.others > 0;
}

/** Nota única: experiência e filmes avaliados antes dos critérios. */
export type SingleScore = { nota: number };

/** Critérios de filme. Suspense e plot twist ausentes = "não se aplica". */
export type FilmCriteria = {
  fotografia: number;
  musica: number;
  suspense?: number;
  atores: number;
  plot_twist?: number;
};

export type MovieCriteria = SingleScore | FilmCriteria;

export const FILM_LABELS = {
  fotografia: "Fotografia",
  musica: "Música",
  suspense: "Suspense",
  atores: "Atores",
  plot_twist: "Plot twist",
} as const;

export type FilmKey = keyof typeof FILM_LABELS;
export const FILM_KEYS = Object.keys(FILM_LABELS) as FilmKey[];
/** Critérios que têm o botão "Não se aplica". */
export const FILM_OPTIONAL: readonly FilmKey[] = ["suspense", "plot_twist"];
/** Valor do formulário para "Não se aplica"; não é gravado. */
export const NOT_APPLICABLE = "na";
export const FILM_MISSING = "Dê nota para todos os critérios ou marque “Não se aplica”";

/** Média dos critérios avaliados; "não se aplica" fica fora. `null` sem nenhum. */
export function filmScore(c: Partial<FilmCriteria>): number | null {
  const values = FILM_KEYS.flatMap((k) => c[k] ?? []);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/** "Fotografia 5 · Música 4"; `null` quando a avaliação não é por critérios de filme. */
export function filmBreakdown(c: Criteria | MovieCriteria): string | null {
  if (!("fotografia" in c)) return null;
  return FILM_KEYS.flatMap((k) => (c[k] == null ? [] : `${FILM_LABELS[k]} ${c[k]}`)).join(" · ");
}

function movieScore(c: MovieCriteria): number {
  return "nota" in c ? c.nota : (filmScore(c) ?? 0);
}

/** Nota de um membro: a nota única ou a média dos critérios (filme ou restaurante). */
export function scoreOf(c: Criteria | MovieCriteria, visitCount: number): number {
  return "ambiente" in c ? memberScore(c, visitCount) : movieScore(c);
}

/** Média das notas de filme visíveis; `null` se ninguém avaliou. */
export function movieSpaceScore(ratings: { criteria: MovieCriteria }[]): number | null {
  if (ratings.length === 0) return null;
  return ratings.reduce((acc, r) => acc + movieScore(r.criteria), 0) / ratings.length;
}

/** Nota às cegas: só mostra a média quando todos que avaliaram estão visíveis para mim. */
export function blindMovieScore(
  visible: { author_id: string | null; criteria: MovieCriteria }[],
  authorIds: string[],
): number | null {
  if (authorIds.some((a) => !visible.some((r) => r.author_id === a))) return null;
  return movieSpaceScore(visible);
}
