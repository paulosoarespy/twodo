import "server-only";
import { timed } from "@/lib/timing";
import { getSessionState } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/members";
import { spaceScore, type Criteria } from "@/lib/ratings";
import type { EntryView } from "@/components/entries/entry-list";
import type { Database } from "@/types/database";

export type Item = Database["public"]["Tables"]["items"]["Row"];
export type ItemStatus = "want" | "done";
export type RestaurantMeta = {
  address?: string | null;
  google_rating?: number | null;
  google_ratings_count?: number | null;
  category?: string | null;
  maps_url?: string | null;
  photo_name?: string | null;
};
export type RestaurantListItem = Item & { visit_count: number; last_visit: string | null };

export function itemErrorMessage(
  err: { code?: string; message: string },
  kind: string = "restaurant",
): string {
  if (err.code === "23505")
    return kind === "movie" ? "Esse filme já está na lista" : "Esse restaurante já está na lista";
  return "Algo deu errado. Tente de novo.";
}

export function meta(item: Item): RestaurantMeta {
  return (item.metadata ?? {}) as RestaurantMeta;
}

/** Restaurantes do espaço (RLS limita ao espaço do usuário), favoritos primeiro. */
async function listRestaurantsImpl(
  status: ItemStatus,
  tag?: string,
): Promise<RestaurantListItem[]> {
  const supabase = await createClient();
  let query = supabase.from("items").select("*").eq("kind", "restaurant").eq("status", status);
  if (tag) query = query.contains("tags", [tag]);
  const { data: items } = await query;
  if (!items?.length) return [];

  const { data: stats } = await supabase
    .from("item_stats")
    .select("item_id, visit_count, last_visit")
    .in(
      "item_id",
      items.map((i) => i.id),
    );
  const byId = new Map((stats ?? []).map((s) => [s.item_id, s]));

  const rows = items.map((i) => ({
    ...i,
    visit_count: byId.get(i.id)?.visit_count ?? 0,
    last_visit: byId.get(i.id)?.last_visit ?? null,
  }));
  const key = (r: RestaurantListItem) =>
    (status === "done" ? r.last_visit : null) ?? r.created_at;
  return rows.sort(
    (a, b) => Number(b.favorite) - Number(a.favorite) || key(b).localeCompare(key(a)),
  );
}

async function countRestaurantsImpl(): Promise<Record<ItemStatus, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("status").eq("kind", "restaurant");
  const counts = { want: 0, done: 0 };
  for (const r of data ?? []) counts[r.status as ItemStatus]++;
  return counts;
}

export const PHOTO_BUCKET = "photos";

export type RatingView = { author: Member; criteria: Criteria; updated_at: string };

export type RestaurantDetail = Item & {
  visit_count: number;
  entries: EntryView[];
  ratings: RatingView[];
  /** Avaliaram, mas a nota está escondida para mim (nota às cegas). */
  pendingAuthors: Member[];
};

/** Restaurante do espaço com visitas (autor + foto assinada). `null` se não existe ou é de outro espaço. */
async function getRestaurantImpl(id: string): Promise<RestaurantDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  // Item, registros, notas e membros (da sessão, já em cache) em paralelo.
  const [{ data: item }, { data: entries }, members, { data: ratingRows }, { data: authorIds }] = await Promise.all([
    supabase.from("items").select("*").eq("id", id).eq("kind", "restaurant").maybeSingle(),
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

  const byId = new Map(members.map((m) => [m.id, m]));
  const authorOf = (id: string): Member =>
    byId.get(id) ?? { id, display_name: "Ex-membro", shape: "hexagono", color: null };
  return {
    ...item,
    visit_count: rows.length,
    ratings: (ratingRows ?? []).map((r) => ({
      author: authorOf(r.author_id),
      criteria: r.criteria as Criteria,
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

export type RankedItem = Item & { score: number; visit_count: number };

/** Restaurantes "Já fomos" com pelo menos uma avaliação, com a nota do espaço. */
async function listRankedImpl(tag?: string): Promise<RankedItem[]> {
  const supabase = await createClient();
  let query = supabase.from("items").select("*").eq("kind", "restaurant").eq("status", "done");
  if (tag) query = query.contains("tags", [tag]);
  const { data: items } = await query;
  if (!items?.length) return [];
  const ids = items.map((i) => i.id);

  // Nota às cegas: o RLS só devolve a avaliação do outro se eu também avaliei.
  const [{ data: ratings }, { data: stats }] = await Promise.all([
    supabase.from("ratings").select("item_id, criteria").in("item_id", ids),
    supabase.from("item_stats").select("item_id, visit_count").in("item_id", ids),
  ]);
  const visits = new Map((stats ?? []).map((s) => [s.item_id, s.visit_count ?? 0]));

  return items.flatMap((item) => {
    const own = (ratings ?? [])
      .filter((r) => r.item_id === item.id)
      .map((r) => ({ criteria: r.criteria as Criteria }));
    const visitCount = visits.get(item.id) ?? 0;
    const score = spaceScore(own, visitCount);
    return score == null ? [] : [{ ...item, score, visit_count: visitCount }];
  });
}

/** Tags usadas nos restaurantes do espaço, das mais usadas para as menos. */
async function spaceTagsImpl(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("tags").eq("kind", "restaurant");
  const count = new Map<string, number>();
  for (const row of data ?? []) for (const t of row.tags) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}

export function listRestaurants(...args: Parameters<typeof listRestaurantsImpl>) {
  return timed("listRestaurants", () => listRestaurantsImpl(...args));
}

export function countRestaurants(...args: Parameters<typeof countRestaurantsImpl>) {
  return timed("countRestaurants", () => countRestaurantsImpl(...args));
}

export function getRestaurant(...args: Parameters<typeof getRestaurantImpl>) {
  return timed("getRestaurant", () => getRestaurantImpl(...args));
}

export function listRanked(...args: Parameters<typeof listRankedImpl>) {
  return timed("listRanked", () => listRankedImpl(...args));
}

export function spaceTags(...args: Parameters<typeof spaceTagsImpl>) {
  return timed("spaceTags", () => spaceTagsImpl(...args));
}
