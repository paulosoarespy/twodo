import "server-only";
import { timed } from "@/lib/timing";
import { getSessionState } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { PHOTO_BUCKET } from "@/lib/items";
import { coverPath, ENTRY_COLUMNS, registrantNote, type EntryRow } from "@/lib/entries";
import { authorOf as authorOfMember, type Member } from "@/lib/members";
import type { ItemKind } from "@/lib/revalidate";
import { mergeTimeline, type TimelineCursor, type TimelineEvent } from "@/lib/timeline-rules";

export type { TimelineCursor, TimelineEvent };

/** Filtro PostgREST "mais antigo que o cursor" para a coluna de data dada. */
function cursorFilter(dateCol: string, c: TimelineCursor): string {
  const ts = `"${c.created_at}"`;
  return [
    `${dateCol}.lt.${c.date}`,
    `and(${dateCol}.eq.${c.date},created_at.lt.${ts})`,
    `and(${dateCol}.eq.${c.date},created_at.eq.${ts},id.lt.${c.id})`,
  ].join(",");
}

async function getTimelineImpl(
  cursor: TimelineCursor | null,
  limit = 30,
): Promise<{ events: TimelineEvent[]; next: TimelineCursor | null }> {
  const supabase = await createClient();
  let entriesQ = supabase
    .from("entries")
    .select(`${ENTRY_COLUMNS}, item:items(id, kind, title, image_url)`)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);
  let tripsQ = supabase
    .from("trips")
    .select("id, start_date, end_date, created_at, destination")
    .not("start_date", "is", null)
    .lte("start_date", todayISO())
    .order("start_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);
  if (cursor) {
    entriesQ = entriesQ.or(cursorFilter("date", cursor));
    tripsQ = tripsQ.or(cursorFilter("start_date", cursor));
  }
  const [{ data: entries }, { data: trips }, { members }] = await Promise.all([entriesQ, tripsQ, getSessionState()]);

  const authorOf = (id: string | null): Member => authorOfMember(id, members);

  type Row = EntryRow & { item: { id: string; kind: string; title: string; image_url: string | null } | null };
  const entryEvents: (TimelineEvent & { type: "entry" })[] = ((entries ?? []) as unknown as Row[]).flatMap((e) => {
    const item = e.item;
    if (!item) return [];
    // Só o comentário de quem registrou: o cartão mostra o nome dessa pessoa.
    const lead = registrantNote(e);
    return [
      {
        type: "entry" as const,
        id: e.id,
        date: e.date,
        created_at: e.created_at,
        kind: item.kind as ItemKind,
        item: { id: item.id, title: item.title, image_url: item.image_url },
        author: authorOf(e.author_id),
        note: lead?.note ?? null,
        dish: lead?.dish ?? null,
        negative: e.negative,
        photo_url: coverPath(e), // trocado pela URL assinada abaixo
      },
    ];
  });
  const tripEvents: TimelineEvent[] = (trips ?? []).map((t) => ({
    type: "trip",
    id: t.id,
    date: t.start_date as string,
    created_at: t.created_at,
    destination: t.destination,
    end_date: t.end_date,
  }));

  const merged = mergeTimeline(entryEvents, tripEvents, limit);
  const shown = merged.events.filter((e): e is TimelineEvent & { type: "entry" } => e.type === "entry");
  const paths = shown.map((e) => e.photo_url).filter((p): p is string => Boolean(p));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
    for (const s of data ?? []) if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
  }
  return {
    next: merged.next,
    events: merged.events.map((e) =>
      e.type === "entry" ? { ...e, photo_url: e.photo_url ? (signed.get(e.photo_url) ?? null) : null } : e,
    ),
  };
}

export function getTimeline(...args: Parameters<typeof getTimelineImpl>) {
  return timed("getTimeline", () => getTimelineImpl(...args));
}
