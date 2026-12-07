import "server-only";
import { savingsSummary, type Contribution, type SavingsSummary } from "@/lib/savings";
import { timed } from "@/lib/timing";
import { getSessionState } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/members";
import type { Item } from "@/lib/items";
import { sortTrips, tripPhase, type TripPhase } from "@/lib/trip-rules";
import type { Database } from "@/types/database";

export type Trip = Database["public"]["Tables"]["trips"]["Row"];
export type TripListItem = Trip & { phase: TripPhase; item_count: number };
export type TripDetail = Trip & {
  phase: TripPhase;
  restaurants: Item[];
  experiences: Item[];
  author: Member;
  contributions: Contribution[];
  savings: SavingsSummary;
  /** Quem está vendo (para mostrar "apagar" só nos próprios aportes). */
  viewerId: string;
};

async function listTripsImpl(today: string): Promise<TripListItem[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("trips").select("*, trip_items(count)");
  const rows = (data ?? []).map(({ trip_items, ...t }) => ({
    ...t,
    phase: tripPhase(t.start_date, t.end_date, today),
    item_count: (trip_items as unknown as { count: number }[])[0]?.count ?? 0,
  }));
  return sortTrips(rows);
}

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/** Viagem com os itens ligados: viagem, vínculos e sessão numa rodada só. */
async function getTripDetailImpl(id: string, today: string): Promise<TripDetail | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const [{ data: trip }, { data: links }, { data: contributionRows }, { members, userId }] = await Promise.all([
    supabase.from("trips").select("*").eq("id", id).maybeSingle(),
    supabase.from("trip_items").select("created_at, item:items(*)").eq("trip_id", id).order("created_at"),
    supabase
      .from("trip_contributions")
      .select("id, author_id, amount_cents, date, note")
      .eq("trip_id", id)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    getSessionState(),
  ]);
  if (!trip) return null;
  const items = (links ?? []).flatMap((l) => (l.item ? [l.item as Item] : []));
  const memberOf = (memberId: string): Member =>
    members.find((m) => m.id === memberId) ??
    ({ id: memberId, display_name: "Ex-membro", shape: "hexagono", color: null } as Member);
  const author = memberOf(trip.created_by);
  const rows = contributionRows ?? [];
  return {
    ...trip,
    phase: tripPhase(trip.start_date, trip.end_date, today),
    restaurants: items.filter((i) => i.kind === "restaurant"),
    experiences: items.filter((i) => i.kind === "experience"),
    author,
    contributions: rows.map((c) => ({
      id: c.id,
      author: memberOf(c.author_id),
      amount_cents: c.amount_cents,
      date: c.date,
      note: c.note,
    })),
    savings: savingsSummary(trip.savings_goal_cents, rows, members),
    viewerId: userId ?? "",
  };
}

async function tripsForItemImpl(itemId: string): Promise<{ id: string; destination: string }[]> {
  if (!isUuid(itemId)) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("trip_items").select("trip:trips(id, destination)").eq("item_id", itemId);
  return (data ?? []).flatMap((r) => (r.trip ? [r.trip as { id: string; destination: string }] : []));
}

/** Restaurantes e experiências do espaço que ainda não estão na viagem. */
async function linkableItemsImpl(tripId: string): Promise<{ restaurants: Item[]; experiences: Item[] }> {
  if (!isUuid(tripId)) return { restaurants: [], experiences: [] };
  const supabase = await createClient();
  const [{ data: items }, { data: linked }] = await Promise.all([
    supabase.from("items").select("*").in("kind", ["restaurant", "experience"]).order("title"),
    supabase.from("trip_items").select("item_id").eq("trip_id", tripId),
  ]);
  const taken = new Set((linked ?? []).map((l) => l.item_id));
  const free = (items ?? []).filter((i) => !taken.has(i.id));
  return {
    restaurants: free.filter((i) => i.kind === "restaurant"),
    experiences: free.filter((i) => i.kind === "experience"),
  };
}

export function listTrips(...args: Parameters<typeof listTripsImpl>) {
  return timed("listTrips", () => listTripsImpl(...args));
}

export function getTripDetail(...args: Parameters<typeof getTripDetailImpl>) {
  return timed("getTripDetail", () => getTripDetailImpl(...args));
}

export function tripsForItem(...args: Parameters<typeof tripsForItemImpl>) {
  return timed("tripsForItem", () => tripsForItemImpl(...args));
}

export function linkableItems(...args: Parameters<typeof linkableItemsImpl>) {
  return timed("linkableItems", () => linkableItemsImpl(...args));
}
