"use server";

import { revalidatePath } from "next/cache";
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
      metadata: { address: parsed.data.address, category: parsed.data.category },
    })
    .select("id")
    .single();
  if (error) return { error: itemErrorMessage(error) };
  redirect(`/restaurantes/${data.id}`);
}

export async function toggleFavorite(itemId: string): Promise<ItemFormState> {
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("favorite").eq("id", itemId).single();
  if (!item) return { error: "Restaurante não encontrado." };
  const { error } = await supabase
    .from("items")
    .update({ favorite: !item.favorite })
    .eq("id", itemId);
  if (error) return { error: itemErrorMessage(error) };
  revalidatePath("/restaurantes", "layout");
  return {};
}

export async function setStatus(itemId: string, status: ItemStatus): Promise<ItemFormState> {
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ status }).eq("id", itemId);
  if (error) return { error: itemErrorMessage(error) };
  revalidatePath("/restaurantes", "layout");
  return {};
}

/** Apaga o restaurante, as visitas (cascade) e as fotos do Storage. */
export async function deleteItem(itemId: string): Promise<ItemFormState> {
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("space_id")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) return { error: "Restaurante não encontrado." };

  const folder = `${item.space_id}/${itemId}`;
  const { data: files } = await supabase.storage.from(PHOTO_BUCKET).list(folder);
  const { error } = await supabase.from("items").delete().eq("id", itemId);
  if (error) return { error: itemErrorMessage(error) };
  if (files?.length) {
    await supabase.storage.from(PHOTO_BUCKET).remove(files.map((f) => `${folder}/${f.name}`));
  }
  revalidatePath("/restaurantes", "layout");
  redirect("/restaurantes");
}
