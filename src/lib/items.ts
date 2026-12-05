import "server-only";
import { createClient } from "@/lib/supabase/server";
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

export function itemErrorMessage(err: { code?: string; message: string }): string {
  if (err.code === "23505") return "Esse restaurante já está na lista";
  return "Algo deu errado. Tente de novo.";
}

export function meta(item: Item): RestaurantMeta {
  return (item.metadata ?? {}) as RestaurantMeta;
}

/** Restaurantes do espaço (RLS limita ao espaço do usuário), favoritos primeiro. */
export async function listRestaurants(status: ItemStatus): Promise<RestaurantListItem[]> {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("items")
    .select("*")
    .eq("kind", "restaurant")
    .eq("status", status);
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

export async function countRestaurants(): Promise<Record<ItemStatus, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("status").eq("kind", "restaurant");
  const counts = { want: 0, done: 0 };
  for (const r of data ?? []) counts[r.status as ItemStatus]++;
  return counts;
}
