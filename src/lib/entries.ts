import "server-only";

import type { EntryView } from "@/components/entries/entry-list";
import { ENTRY_COLUMNS } from "@/lib/entry-columns";
import { timed } from "@/lib/timing";
import { getSessionState } from "@/lib/profile";
import { authorOf, type Member } from "@/lib/members";
import type { ItemKind } from "@/lib/kind-path";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const PHOTO_BUCKET = "photos";

export { ENTRY_COLUMNS };

export type EntryRow = {
  id: string;
  date: string;
  created_at: string;
  author_id: string | null;
  negative: boolean;
  entry_notes: { id: string; author_id: string | null; note: string | null; dish: string | null; created_at: string }[];
  entry_photos: { id: string; author_id: string | null; path: string; created_at: string }[];
};

const byCreated = <T extends { created_at: string }>(a: T, b: T) =>
  a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;

/** URLs assinadas (1 h) dos caminhos, num pedido só. */
export async function signPhotos(supabase: Supabase, paths: string[]): Promise<Map<string, string>> {
  const signed = new Map<string, string>();
  const unique = [...new Set(paths)];
  if (unique.length === 0) return signed;
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(unique, 3600);
  for (const s of data ?? []) if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
  return signed;
}

/** Comentário que representa a visita nas listas: o de quem registrou, ou o primeiro. */
export function leadNote(row: EntryRow) {
  const notes = [...row.entry_notes].sort(byCreated);
  return notes.find((n) => n.author_id === row.author_id) ?? notes[0] ?? null;
}

/** Comentário de quem registrou a visita, ou `null`. A linha do tempo mostra o texto com o nome de quem registrou. */
export function registrantNote(row: EntryRow) {
  return row.entry_notes.find((n) => n.author_id !== null && n.author_id === row.author_id) ?? null;
}

/** Primeira foto da visita (capa nas listas). */
export function coverPath(row: EntryRow): string | null {
  return [...row.entry_photos].sort(byCreated)[0]?.path ?? null;
}

export function toEntryView(row: EntryRow, members: Member[], signed: Map<string, string>): EntryView {
  const lead = leadNote(row);
  const cover = coverPath(row);
  return {
    id: row.id,
    date: row.date,
    negative: row.negative,
    author: authorOf(row.author_id, members),
    commenters: [...row.entry_notes].sort(byCreated).map((n) => authorOf(n.author_id, members)),
    note: lead?.note ?? null,
    dish: lead?.dish ?? null,
    photo_count: row.entry_photos.length,
    cover_url: cover ? (signed.get(cover) ?? null) : null,
  };
}

/** Visitas do item, mais recentes primeiro. */
export async function itemEntryRows(supabase: Supabase, itemId: string): Promise<EntryRow[]> {
  const { data } = await supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("item_id", itemId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as EntryRow[];
}

/** Linhas da lista de visitas, com a capa assinada. */
export async function entryViews(supabase: Supabase, rows: EntryRow[], members: Member[]): Promise<EntryView[]> {
  const signed = await signPhotos(
    supabase,
    rows.map(coverPath).filter((p): p is string => Boolean(p)),
  );
  return rows.map((r) => toEntryView(r, members, signed));
}

export type EntryDetail = {
  id: string;
  date: string;
  negative: boolean;
  item: { id: string; title: string; kind: ItemKind };
  author: Member;
  /** A pessoa logada registrou esta visita. */
  mine: boolean;
  notes: { id: string; author: Member; note: string | null; dish: string | null; mine: boolean }[];
  photos: { id: string; url: string | null; author: Member; mine: boolean }[];
};

/** Uma visita com todos os comentários e fotos (URL assinada por 1 h). `null` se não existe ou é de outro espaço. */
async function getEntryImpl(entryId: string): Promise<EntryDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(entryId)) return null;
  const supabase = await createClient();
  const [{ data }, { userId, members }] = await Promise.all([
    supabase.from("entries").select(`${ENTRY_COLUMNS}, item:items(id, title, kind)`).eq("id", entryId).maybeSingle(),
    getSessionState(),
  ]);
  const row = data as unknown as (EntryRow & { item: { id: string; title: string; kind: string } | null }) | null;
  if (!row?.item) return null;
  const photos = [...row.entry_photos].sort(byCreated);
  const signed = await signPhotos(
    supabase,
    photos.map((p) => p.path),
  );
  const mine = (id: string | null) => Boolean(userId && id === userId);
  return {
    id: row.id,
    date: row.date,
    negative: row.negative,
    item: { id: row.item.id, title: row.item.title, kind: row.item.kind as ItemKind },
    author: authorOf(row.author_id, members),
    mine: mine(row.author_id),
    notes: [...row.entry_notes].sort(byCreated).map((n) => ({
      id: n.id,
      author: authorOf(n.author_id, members),
      note: n.note,
      dish: n.dish,
      mine: mine(n.author_id),
    })),
    photos: photos.map((p) => ({
      id: p.id,
      url: signed.get(p.path) ?? null,
      author: authorOf(p.author_id, members),
      mine: mine(p.author_id),
    })),
  };
}

export function getEntry(entryId: string) {
  return timed("getEntry", () => getEntryImpl(entryId));
}
