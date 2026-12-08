import type { Member } from "@/lib/members";
import type { ItemKind } from "@/lib/revalidate";

export type TimelineEvent =
  | {
      type: "entry";
      id: string;
      date: string;
      created_at: string;
      kind: ItemKind;
      item: { id: string; title: string; image_url: string | null };
      author: Member;
      note: string | null;
      dish: string | null;
      negative: boolean;
      photo_url: string | null;
    }
  | { type: "trip"; id: string; date: string; created_at: string; destination: string; end_date: string | null };

export type TimelineCursor = { date: string; created_at: string; id: string };

/** Comparação crua de string (ordem de bytes), a mesma do Postgres para ISO e uuid; `localeCompare` ignora hífens e caixa. */
function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Ordem da linha do tempo: data, depois created_at, depois id, tudo decrescente. */
function compare(a: TimelineCursor, b: TimelineCursor): number {
  return cmp(b.date, a.date) || cmp(b.created_at, a.created_at) || cmp(b.id, a.id);
}

/** O evento vem depois do cursor (é mais antigo na ordem da linha do tempo). */
export function afterCursor(e: TimelineCursor, c: TimelineCursor): boolean {
  return compare(c, e) < 0;
}

export function encodeCursor(c: TimelineCursor): string {
  return Buffer.from(JSON.stringify(c)).toString("base64url");
}

export function decodeCursor(s: string | undefined): TimelineCursor | null {
  if (!s) return null;
  try {
    const v = JSON.parse(Buffer.from(s, "base64url").toString("utf8"));
    if (
      v &&
      typeof v.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(v.date) &&
      typeof v.created_at === "string" &&
      !Number.isNaN(Date.parse(v.created_at)) &&
      typeof v.id === "string" &&
      /^[0-9a-f-]{36}$/i.test(v.id)
    ) {
      return { date: v.date, created_at: v.created_at, id: v.id };
    }
  } catch {}
  return null;
}

export function mergeTimeline(
  entries: TimelineEvent[],
  trips: TimelineEvent[],
  limit: number,
): { events: TimelineEvent[]; next: TimelineCursor | null } {
  const all = [...entries, ...trips].sort(compare);
  const events = all.slice(0, limit);
  const last = events[events.length - 1];
  const next = all.length > limit && last ? { date: last.date, created_at: last.created_at, id: last.id } : null;
  return { events, next };
}

const monthFmt = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

function upperFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function groupByMonth(events: TimelineEvent[]): { month: string; label: string; events: TimelineEvent[] }[] {
  const groups: { month: string; label: string; events: TimelineEvent[] }[] = [];
  for (const e of events) {
    const month = e.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.month !== month) {
      g = { month, label: upperFirst(monthFmt.format(new Date(`${month}-01T00:00:00Z`))), events: [] };
      groups.push(g);
    }
    g.events.push(e);
  }
  return groups;
}
