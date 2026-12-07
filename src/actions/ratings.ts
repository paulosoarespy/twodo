"use server";

import { revalidateKind } from "@/lib/revalidate";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CONSISTENCY_MIN_VISITS, ratingErrorMessage, wasRevealed } from "@/lib/ratings";

export type RatingFormState = { error?: string; ok?: boolean; revealed?: boolean };

const score = z.coerce.number().int().min(1).max(5);
const schema = z.object({
  ambiente: score,
  comida: score,
  atendimento: score,
  consistencia: score.optional(),
});
const movieSchema = z.object({ nota: score });

export async function saveRating(
  itemId: string,
  _prev: RatingFormState,
  formData: FormData,
): Promise<RatingFormState> {
  const raw = Object.fromEntries(
    ["ambiente", "comida", "atendimento", "consistencia"]
      .map((k) => [k, formData.get(k)])
      .filter(([, v]) => v !== null && v !== ""),
  );
  const supabase = await createClient();
  const [{ data: item }, { data: stats }] = await Promise.all([
    supabase.from("items").select("id, space_id, status, kind").eq("id", itemId).maybeSingle(),
    supabase.from("item_stats").select("visit_count").eq("item_id", itemId).maybeSingle(),
  ]);
  if (!item) return { error: "Item não encontrado." };

  let criteria: Record<string, number>;
  if (item.kind === "movie" || item.kind === "experience") {
    const movie = movieSchema.safeParse({ nota: formData.get("nota") ?? "" });
    if (!movie.success) return { error: "Dê uma nota de 1 a 5" };
    criteria = movie.data;
  } else {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { error: "Dê nota para ambiente, comida e atendimento" };
    if (parsed.data.consistencia != null && (stats?.visit_count ?? 0) < CONSISTENCY_MIN_VISITS) {
      return { error: ratingErrorMessage({ message: "consistency_locked" }) };
    }
    criteria = parsed.data;
  }
  if (item.status !== "done") return { error: ratingErrorMessage({ message: "item_not_done" }, item.kind) };

  const [{ data: authors }, { data: auth }] = await Promise.all([
    supabase.rpc("rating_authors", { p_item_id: item.id }),
    supabase.auth.getClaims(),
  ]);
  const me = auth?.claims.sub;
  const ids = authors ?? [];
  const revealed = wasRevealed({
    mine: ids.includes(me ?? ""),
    others: ids.filter((id) => id !== me).length,
  });

  const { error } = await supabase
    .from("ratings")
    .upsert(
      { item_id: item.id, space_id: item.space_id, criteria },
      { onConflict: "item_id,author_id" },
    );
  if (error) return { error: ratingErrorMessage(error, item.kind) };
  revalidateKind(item.kind);
  return { ok: true, revealed };
}
