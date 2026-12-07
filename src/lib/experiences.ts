import "server-only";
import { timed } from "@/lib/timing";
import { getSessionState } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/members";
import { blindMovieScore, type MovieCriteria } from "@/lib/ratings";
import { PHOTO_BUCKET, type Item, type ItemStatus } from "@/lib/items";
import type { EntryView } from "@/components/entries/entry-list";

export type ExperienceMeta = { place?: string | null; link?: string | null };
export type ExperienceListItem = Item & { score: number | null; done_count: number; last_done: string | null };
export type ExperienceRatingView = { author: Member; criteria: MovieCriteria; updated_at: string };
export type ExperienceDetail = Item & {
  done_count: number;
  entries: EntryView[];
  ratings: ExperienceRatingView[];
  pendingAuthors: Member[];
};

export function experienceMeta(item: Item): ExperienceMeta {
  return (item.metadata ?? {}) as ExperienceMeta;
}

async function listExperiencesImpl(status: ItemStatus): Promise<ExperienceListItem[]> {
  const supabase = await createClient();
  const { data: items } = await supabase.from("items").select("*").eq("kind", "experience").eq("status", status);
  if (!items?.length) return [];
  const ids = items.map((i) => i.id);

  const [{ data: ratings }, { data: stats }, authors] = await Promise.all([
    supabase.from("ratings").select("item_id, author_id, criteria").in("item_id", ids),
    supabase.from("item_stats").select("item_id, visit_count, last_visit").in("item_id", ids),
    Promise.all(ids.map(async (id) => (await supabase.rpc("rating_authors", { p_item_id: id })).data ?? [])),
  ]);
  const byId = new Map((stats ?? []).map((s) => [s.item_id, s]));
  const rows = items.map((i, idx) => ({
    ...i,
    score: blindMovieScore(
      (ratings ?? [])
        .filter((r) => r.item_id === i.id)
        .map((r) => ({ author_id: r.author_id, criteria: r.criteria as MovieCriteria })),
      authors[idx],
    ),
    done_count: byId.get(i.id)?.visit_count ?? 0,
    last_done: byId.get(i.id)?.last_visit ?? null,
  }));
  const key = (r: ExperienceListItem) => (status === "done" ? r.last_done : null) ?? r.created_at;
  return rows.sort((a, b) => Number(b.favorite) - Number(a.favorite) || key(b).localeCompare(key(a)));
}

async function countExperiencesImpl(): Promise<Record<ItemStatus, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("status").eq("kind", "experience");
  const counts = { want: 0, done: 0 };
  for (const r of data ?? []) counts[r.status as ItemStatus]++;
  return counts;
}

/** Experiência do espaço com registros e notas. `null` se não existe ou é de outro espaço. */
async function getExperienceDetailImpl(id: string): Promise<ExperienceDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const [{ data: item }, { data: entries }, members, { data: ratingRows }, { data: authorIds }] = await Promise.all([
    supabase.from("items").select("*").eq("id", id).eq("kind", "experience").maybeSingle(),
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
  const authorOf = (a: string): Member =>
    byId.get(a) ?? { id: a, display_name: "Ex-membro", shape: "hexagono", color: null };

  return {
    ...item,
    done_count: rows.length,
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

export function listExperiences(...args: Parameters<typeof listExperiencesImpl>) {
  return timed("listExperiences", () => listExperiencesImpl(...args));
}

export function countExperiences(...args: Parameters<typeof countExperiencesImpl>) {
  return timed("countExperiences", () => countExperiencesImpl(...args));
}

export function getExperienceDetail(...args: Parameters<typeof getExperienceDetailImpl>) {
  return timed("getExperienceDetail", () => getExperienceDetailImpl(...args));
}
