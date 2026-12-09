import "server-only";
import { timed } from "@/lib/timing";
import { createClient } from "@/lib/supabase/server";
import type { Item } from "@/lib/items";
import type { MatchKind } from "@/lib/match-rules";

async function getSwipeQueueImpl(kind: MatchKind): Promise<Item[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("swipe_queue", { p_kind: kind });
  return (data ?? []) as Item[];
}

async function getMatchesImpl(kind: MatchKind): Promise<Item[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("space_matches", { p_kind: kind });
  return (data ?? []) as Item[];
}

export function getSwipeQueue(...args: Parameters<typeof getSwipeQueueImpl>) {
  return timed("getSwipeQueue", () => getSwipeQueueImpl(...args));
}

export function getMatches(...args: Parameters<typeof getMatchesImpl>) {
  return timed("getMatches", () => getMatchesImpl(...args));
}

async function getUnseenMatchesImpl(): Promise<Item[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("unseen_matches");
  return (data ?? []) as Item[];
}

/** Matches do espaço (todos os tipos) que a pessoa logada ainda não viu. */
export function getUnseenMatches() {
  return timed("getUnseenMatches", () => getUnseenMatchesImpl());
}
