"use server";

import { revalidateKind } from "@/lib/revalidate";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  CONSISTENCY_MIN_VISITS,
  FILM_KEYS,
  FILM_MISSING,
  FILM_OPTIONAL,
  NOT_APPLICABLE,
  ratingErrorMessage,
  wasRevealed,
} from "@/lib/ratings";

export type RatingFormState = { error?: string; ok?: boolean; revealed?: boolean };

const score = z.coerce.number().int().min(1).max(5);
const schema = z.object({
  ambiente: score,
  comida: score,
  atendimento: score,
  consistencia: score.optional(),
});
const singleSchema = z.object({ nota: score });
const filmSchema = z.object({
  fotografia: score,
  musica: score,
  suspense: score.optional(),
  atores: score,
  plot_twist: score.optional(),
});

/** Critérios de filme do formulário: cada um precisa de nota ou, se puder, "não se aplica". */
function parseFilm(formData: FormData) {
  const raw: Record<string, FormDataEntryValue> = {};
  for (const k of FILM_KEYS) {
    const v = formData.get(k);
    if (v === null || v === "") return null;
    if (v === NOT_APPLICABLE && FILM_OPTIONAL.includes(k)) continue;
    raw[k] = v;
  }
  return filmSchema.safeParse(raw).data ?? null;
}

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
  if (item.kind === "movie") {
    const film = parseFilm(formData);
    if (!film) return { error: FILM_MISSING };
    criteria = film;
  } else if (item.kind === "experience") {
    const single = singleSchema.safeParse({ nota: formData.get("nota") ?? "" });
    if (!single.success) return { error: "Dê uma nota de 1 a 5" };
    criteria = single.data;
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
