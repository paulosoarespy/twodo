"use server";

import { revalidatePath } from "next/cache";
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
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: "Dê nota para ambiente, comida e atendimento" };

  const supabase = await createClient();
  const [{ data: item }, { data: stats }] = await Promise.all([
    supabase.from("items").select("id, space_id, status").eq("id", itemId).maybeSingle(),
    supabase.from("item_stats").select("visit_count").eq("item_id", itemId).maybeSingle(),
  ]);
  if (!item) return { error: "Restaurante não encontrado." };
  if (item.status !== "done") return { error: ratingErrorMessage({ message: "item_not_done" }) };
  if (parsed.data.consistencia != null && (stats?.visit_count ?? 0) < CONSISTENCY_MIN_VISITS) {
    return { error: ratingErrorMessage({ message: "consistency_locked" }) };
  }

  const [{ data: authors }, { data: auth }] = await Promise.all([
    supabase.rpc("rating_authors", { p_item_id: item.id }),
    supabase.auth.getUser(),
  ]);
  const me = auth.user?.id;
  const ids = authors ?? [];
  const revealed = wasRevealed({
    mine: ids.includes(me ?? ""),
    others: ids.filter((id) => id !== me).length,
  });

  const { error } = await supabase
    .from("ratings")
    .upsert(
      { item_id: item.id, space_id: item.space_id, criteria: parsed.data },
      { onConflict: "item_id,author_id" },
    );
  if (error) return { error: ratingErrorMessage(error) };
  revalidatePath("/restaurantes", "layout");
  return { ok: true, revealed };
}
