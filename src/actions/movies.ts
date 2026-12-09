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

type InsertOutcome = { id: string; error?: undefined } | { id?: undefined; error: string; duplicate?: boolean };

/** Busca o filme no TMDB (no servidor) e grava no espaço. Só o id do TMDB vem do cliente. */
async function insertTmdbMovie(tmdbId: number, status: ItemStatus): Promise<InsertOutcome> {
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
  if (error) return { error: itemErrorMessage(error, "movie"), duplicate: error.code === "23505" };
  revalidateKind("movie");
  return { id: data.id };
}

/** Adiciona e abre a tela do filme. */
export async function addMovie(tmdbId: number, status: ItemStatus): Promise<ItemFormState> {
  const r = await insertTmdbMovie(tmdbId, status);
  if (r.error !== undefined) return { error: r.error };
  redirect(`/filmes/${r.id}`);
}

/**
 * Adiciona sem sair da busca ("Quero ver" vira check). Filme que já está no espaço
 * devolve o id existente, sem erro: o toque duplo ou a lista desatualizada não viram aviso.
 */
export async function quickAddMovie(tmdbId: number, status: ItemStatus): Promise<{ id?: string; error?: string }> {
  const r = await insertTmdbMovie(tmdbId, status);
  if (r.error === undefined) return { id: r.id };
  if (!r.duplicate) return { error: r.error };
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("id")
    .eq("kind", "movie")
    .eq("source", "tmdb")
    .eq("external_id", String(tmdbId))
    .maybeSingle();
  return data ? { id: data.id } : { error: r.error };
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
