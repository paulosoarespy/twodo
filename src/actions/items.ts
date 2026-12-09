"use server";

import { ITEM_PHOTOS_FILTER, ITEM_PHOTOS_SELECT } from "@/lib/entry-columns";
import { kindPath, revalidateKind, revalidateTrips } from "@/lib/revalidate";
import { GOOGLE_RATING_ERROR, parseGoogleRating } from "@/lib/google-rating";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/lib/profile";
import { itemErrorMessage, PHOTO_BUCKET, type ItemStatus } from "@/lib/items";
import { manualRestaurantSchema } from "@/lib/validation";
import type { PlaceResult } from "@/lib/places/types";
import { placeInputSchema } from "@/lib/place-input";

export type ItemFormState = { error?: string };

async function spaceId(): Promise<string> {
  const { space } = await getSessionState();
  if (!space) redirect("/espaco");
  return space.id;
}

export async function addPlace(input: PlaceResult, status: ItemStatus): Promise<ItemFormState> {
  const parsed = placeInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Não foi possível adicionar esse lugar." };
  const place = parsed.data;
  if (status !== "want" && status !== "done") return { error: "Lista inválida." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: await spaceId(),
      kind: "restaurant",
      status,
      source: place.source,
      external_id: place.external_id,
      title: place.title,
      image_url: place.image_url,
      metadata: place.metadata,
    })
    .select("id")
    .single();
  if (error) return { error: itemErrorMessage(error) };
  redirect(`/restaurantes/${data.id}`);
}

export async function addManualRestaurant(
  _prev: ItemFormState,
  formData: FormData,
): Promise<ItemFormState> {
  const parsed = manualRestaurantSchema.safeParse({
    title: formData.get("title") ?? "",
    address: formData.get("address") ?? "",
    category: formData.get("category") ?? "",
    google_rating: formData.get("google_rating") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const status: ItemStatus = formData.get("status") === "done" ? "done" : "want";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: await spaceId(),
      kind: "restaurant",
      status,
      source: "manual",
      title: parsed.data.title,
      metadata: {
        address: parsed.data.address,
        category: parsed.data.category,
        google_rating: parsed.data.google_rating,
      },
    })
    .select("id")
    .single();
  if (error) return { error: itemErrorMessage(error) };
  redirect(`/restaurantes/${data.id}`);
}

async function toggleFlag(itemId: string, flag: "favorite" | "rewatch"): Promise<ItemFormState> {
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("kind, favorite, rewatch")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) return { error: "Item não encontrado." };
  if (flag === "rewatch" && item.kind !== "movie") return { error: "Só filmes podem ir para rever." };
  const { error } = await supabase
    .from("items")
    .update(flag === "favorite" ? { favorite: !item.favorite } : { rewatch: !item.rewatch })
    .eq("id", itemId);
  if (error) return { error: itemErrorMessage(error, item.kind) };
  revalidateKind(item.kind);
  return {};
}

export async function toggleFavorite(itemId: string): Promise<ItemFormState> {
  return toggleFlag(itemId, "favorite");
}

export async function toggleRewatch(itemId: string): Promise<ItemFormState> {
  return toggleFlag(itemId, "rewatch");
}

export async function setStatus(itemId: string, status: ItemStatus): Promise<ItemFormState> {
  if (status !== "want" && status !== "done") return { error: "Lista inválida." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ status })
    .eq("id", itemId)
    .select("kind");
  if (error) return { error: itemErrorMessage(error) };
  revalidateKind(data?.[0]?.kind);
  return {};
}

/** Apaga o item, as visitas (cascade) e as fotos do Storage. */
export async function deleteItem(itemId: string): Promise<ItemFormState> {
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("space_id, kind")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) return { error: "Item não encontrado." };

  // Fotos: as de cada visita (pasta da visita) e as antigas, soltas na pasta do item.
  // Listadas antes, porque o cascade apaga as linhas de entry_photos junto com o item.
  const folder = `${item.space_id}/${itemId}`;
  const [{ data: files }, { data: photos }] = await Promise.all([
    supabase.storage.from(PHOTO_BUCKET).list(folder),
    supabase.from("entry_photos").select(ITEM_PHOTOS_SELECT).eq(ITEM_PHOTOS_FILTER, itemId),
  ]);
  const { data: deleted, error } = await supabase.from("items").delete().eq("id", itemId).select("id");
  if (error) return { error: itemErrorMessage(error) };
  if (!deleted?.length) return { error: "Não foi possível apagar." };
  const paths = new Set([
    ...(files ?? []).filter((f) => f.id !== null).map((f) => `${folder}/${f.name}`),
    ...(photos ?? []).map((p) => p.path),
  ]);
  if (paths.size) await supabase.storage.from(PHOTO_BUCKET).remove([...paths]);
  revalidateKind(item.kind);
  // Restaurantes e experiências aparecem nas viagens.
  if (item.kind === "restaurant" || item.kind === "experience") revalidateTrips();
  redirect(kindPath(item.kind));
}

/** Nota do Google digitada à mão; mantém as outras chaves de metadata. */
export async function setGoogleRating(
  itemId: string,
  _prev: ItemFormState,
  formData: FormData,
): Promise<ItemFormState> {
  const rating = parseGoogleRating(formData.get("google_rating")?.toString() ?? "");
  if (rating === "invalid") return { error: GOOGLE_RATING_ERROR };
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("metadata").eq("id", itemId).single();
  if (!item) return { error: "Item não encontrado." };
  const metadata = { ...((item.metadata ?? {}) as Record<string, unknown>), google_rating: rating };
  const { error } = await supabase.from("items").update({ metadata }).eq("id", itemId);
  if (error) return { error: itemErrorMessage(error) };
  revalidateKind("restaurant");
  return {};
}
