"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/lib/profile";
import { itemErrorMessage, type ItemStatus } from "@/lib/items";
import { manualRestaurantSchema } from "@/lib/validation";
import type { PlaceResult } from "@/lib/places";

export type ItemFormState = { error?: string };

async function spaceId(): Promise<string> {
  const { space } = await getSessionState();
  if (!space) redirect("/espaco");
  return space.id;
}

export async function addPlace(place: PlaceResult, status: ItemStatus): Promise<ItemFormState> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: await spaceId(),
      kind: "restaurant",
      status,
      source: "google",
      external_id: place.external_id,
      title: place.title.slice(0, 120),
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
