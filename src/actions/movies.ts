"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/lib/profile";
import { itemErrorMessage, type ItemStatus } from "@/lib/items";
import { cachedMovie } from "@/lib/tmdb-cache";
import { manualMovieSchema } from "@/lib/validation";
import { revalidateKind } from "@/lib/revalidate";
import type { ItemFormState } from "@/actions/items";

async function spaceId(): Promise<string> {
  const { space } = await getSessionState();
  if (!space) redirect("/espaco");
  return space.id;
}

/** Só o id do TMDB vem do cliente; título, pôster e metadata vêm do TMDB no servidor. */
export async function addMovie(tmdbId: number, status: ItemStatus): Promise<ItemFormState> {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return { error: "Filme inválido." };
  if (status !== "want" && status !== "done") return { error: "Lista inválida." };
  const outcome = await cachedMovie(tmdbId);
  if (!outcome.ok) return { error: "Busca indisponível agora." };
  if (!outcome.value) return { error: "Filme não encontrado." };
  const movie = outcome.value;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: await spaceId(),
      kind: "movie",
      status,
      source: "tmdb",
      external_id: movie.external_id,
      title: movie.title,
      image_url: movie.image_url,
      metadata: movie.metadata,
    })
    .select("id")
    .single();
  if (error) return { error: itemErrorMessage(error, "movie") };
  revalidateKind("movie");
  redirect(`/filmes/${data.id}`);
}

export async function addManualMovie(_prev: ItemFormState, formData: FormData): Promise<ItemFormState> {
  const parsed = manualMovieSchema.safeParse({
    title: formData.get("title") ?? "",
    year: formData.get("year") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const status: ItemStatus = formData.get("status") === "done" ? "done" : "want";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: await spaceId(),
      kind: "movie",
      status,
      source: "manual",
      title: parsed.data.title,
      metadata: {
        year: parsed.data.year,
        overview: null,
        genres: [],
        genre_ids: [],
        tmdb_rating: null,
        runtime: null,
        original_title: null,
      },
    })
    .select("id")
    .single();
  if (error) return { error: itemErrorMessage(error, "movie") };
  revalidateKind("movie");
  redirect(`/filmes/${data.id}`);
}
