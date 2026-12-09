import "server-only";
import { timed } from "@/lib/timing";
import { getSessionState } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { authorOf as authorOfMember, type Member } from "@/lib/members";
import { blindMovieScore, type MovieCriteria } from "@/lib/ratings";
import { PHOTO_BUCKET, type Item } from "@/lib/items";
import type { EntryView } from "@/components/entries/entry-list";
import type { MovieMeta } from "@/lib/movie-types";
import { normalizeTitle } from "@/lib/recommendation";

export type MovieList = "want" | "done" | "rewatch" | "favorite";
export const MOVIE_LISTS: MovieList[] = ["want", "done", "rewatch", "favorite"];
export type MovieListItem = Item & { score: number | null; watch_count: number; last_watch: string | null };

export function movieMeta(item: Item): MovieMeta {
  return {
    year: null,
    overview: null,
    genres: [],
    genre_ids: [],
    tmdb_rating: null,
    runtime: null,
    original_title: null,
    ...((item.metadata ?? {}) as Partial<MovieMeta>),
  };
}

/** Aba da URL. "Rever" deixou de ser aba (12b): a URL antiga cai em "Já vimos". */
export function parseMovieList(v: string | string[] | undefined): MovieList {
  if (v === "rewatch") return "done";
  return MOVIE_LISTS.includes(v as MovieList) ? (v as MovieList) : "want";
}

/** `?ver=lista` mostra a aba inteira um embaixo do outro; sem ele, prateleiras. */
export function parseMovieView(v: string | string[] | undefined): "list" | "shelves" {
  return v === "lista" ? "list" : "shelves";
}

/** Filmes de uma lista, com nota do espaço (só as notas que o RLS deixa ver). */
async function listMoviesImpl(list: MovieList): Promise<MovieListItem[]> {
  const supabase = await createClient();
  let query = supabase.from("items").select("*").eq("kind", "movie");
  if (list === "want" || list === "done") query = query.eq("status", list);
  else query = query.eq(list, true);
  const { data: items } = await query;
  if (!items?.length) return [];
  const ids = items.map((i) => i.id);

  const [{ data: ratings }, { data: stats }, authors] = await Promise.all([
    supabase.from("ratings").select("item_id, author_id, criteria").in("item_id", ids),
    supabase.from("item_stats").select("item_id, visit_count, last_visit").in("item_id", ids),
    // Quem avaliou cada filme (sem a nota), para não mostrar média parcial.
    supabase.rpc("rating_authors_many", { p_item_ids: ids }).then(({ data }) => data ?? []),
  ]);
  const byId = new Map((stats ?? []).map((s) => [s.item_id, s]));
  const rows = items.map((i) => ({
    ...i,
    score: blindMovieScore(
      (ratings ?? [])
        .filter((r) => r.item_id === i.id)
        .map((r) => ({ author_id: r.author_id, criteria: r.criteria as MovieCriteria })),
      authors.filter((a) => a.item_id === i.id).map((a) => a.author_id),
    ),
    watch_count: byId.get(i.id)?.visit_count ?? 0,
    last_watch: byId.get(i.id)?.last_visit ?? null,
  }));
  const key = (r: MovieListItem) => (list === "want" ? null : r.last_watch) ?? r.created_at;
  return rows.sort((a, b) => Number(b.favorite) - Number(a.favorite) || key(b).localeCompare(key(a)));
}

async function countMoviesImpl(): Promise<Record<MovieList, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("status, rewatch, favorite").eq("kind", "movie");
  const counts: Record<MovieList, number> = { want: 0, done: 0, rewatch: 0, favorite: 0 };
  for (const r of data ?? []) {
    if (r.status === "want" || r.status === "done") counts[r.status]++;
    if (r.rewatch) counts.rewatch++;
    if (r.favorite) counts.favorite++;
  }
  return counts;
}

export type MovieRatingView = { author: Member; criteria: MovieCriteria; updated_at: string };
export type MovieDetail = Item & {
  watch_count: number;
  entries: EntryView[];
  ratings: MovieRatingView[];
  pendingAuthors: Member[];
};

/** Filme do espaço com sessões e notas. `null` se não existe ou é de outro espaço. */
async function getMovieDetailImpl(id: string): Promise<MovieDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  // Item, registros, notas e membros (da sessão, já em cache) em paralelo.
  const [{ data: item }, { data: entries }, members, { data: ratingRows }, { data: authorIds }] = await Promise.all([
    supabase.from("items").select("*").eq("id", id).eq("kind", "movie").maybeSingle(),
    supabase
      .from("entries")
      .select("*")
      .eq("item_id", id)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    getSessionState().then((st) => st.members),
    supabase.from("ratings").select("author_id, criteria, updated_at").eq("item_id", id),
    supabase.rpc("rating_authors", { p_item_id: id }),
  ]);
  if (!item) return null;
  const rows = entries ?? [];
  const paths = rows.map((e) => e.photo_path).filter((p): p is string => Boolean(p));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
    for (const s of data ?? []) if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
  }
  const authorOf = (id: string | null): Member => authorOfMember(id, members);

  return {
    ...item,
    watch_count: rows.length,
    ratings: (ratingRows ?? []).map((r) => ({
      author: authorOf(r.author_id),
      criteria: r.criteria as MovieCriteria,
      updated_at: r.updated_at,
    })),
    pendingAuthors: (authorIds ?? [])
      .filter((a) => !(ratingRows ?? []).some((r) => r.author_id === a))
      .map(authorOf),
    entries: rows.map((e) => ({
      id: e.id,
      date: e.date,
      dish: e.dish,
      note: e.note,
      negative: e.negative,
      photo_url: e.photo_path ? (signed.get(e.photo_path) ?? null) : null,
      author: authorOf(e.author_id),
    })),
  };
}

/** Filmes já no espaço (qualquer lista): ids do TMDB e títulos normalizados (pega os manuais). */
async function spaceMovieIdsImpl(): Promise<{ tmdbIds: Set<string>; titles: Set<string> }> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("source, external_id, title").eq("kind", "movie");
  const rows = data ?? [];
  return {
    tmdbIds: new Set(rows.flatMap((r) => (r.source === "tmdb" && r.external_id ? [r.external_id] : []))),
    titles: new Set(rows.map((r) => normalizeTitle(r.title))),
  };
}

/** Filmes do TMDB já no espaço: id do TMDB → id do item (a busca mostra o check). */
async function spaceTmdbMoviesImpl(): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("id, external_id").eq("kind", "movie").eq("source", "tmdb");
  return Object.fromEntries((data ?? []).flatMap((r) => (r.external_id ? [[r.external_id, r.id]] : [])));
}

/**
 * Até 3 gêneros mais frequentes nos favoritos do espaço.
 * Só favoritos (compartilhados), para o filme do dia ser o mesmo para os dois.
 */
async function favoriteGenreIdsImpl(): Promise<number[]> {
  const supabase = await createClient();
  const { data: favorites } = await supabase
    .from("items")
    .select("id, metadata")
    .eq("kind", "movie")
    .eq("favorite", true);

  const count = new Map<number, number>();
  for (const it of favorites ?? []) {
    for (const g of ((it.metadata ?? {}) as Partial<MovieMeta>).genre_ids ?? [])
      count.set(g, (count.get(g) ?? 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([g]) => g);
}

export function listMovies(...args: Parameters<typeof listMoviesImpl>) {
  return timed("listMovies", () => listMoviesImpl(...args));
}

export function countMovies(...args: Parameters<typeof countMoviesImpl>) {
  return timed("countMovies", () => countMoviesImpl(...args));
}

export function getMovieDetail(...args: Parameters<typeof getMovieDetailImpl>) {
  return timed("getMovieDetail", () => getMovieDetailImpl(...args));
}

export function spaceMovieIds(...args: Parameters<typeof spaceMovieIdsImpl>) {
  return timed("spaceMovieIds", () => spaceMovieIdsImpl(...args));
}

export function favoriteGenreIds(...args: Parameters<typeof favoriteGenreIdsImpl>) {
  return timed("favoriteGenreIds", () => favoriteGenreIdsImpl(...args));
}

export function spaceTmdbMovies() {
  return timed("spaceTmdbMovies", () => spaceTmdbMoviesImpl());
}
