"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SwipeResult = { matched?: boolean; error?: string };

export async function swipeItem(itemId: string, choice: "like" | "pass"): Promise<SwipeResult> {
  if (choice !== "like" && choice !== "pass") return { error: "Escolha inválida." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("swipe", { p_item_id: itemId, p_choice: choice });
  if (error) {
    return {
      error: error.message.includes("item_not_found")
        ? "Esse item não está mais na lista."
        : "Algo deu errado. Tente de novo.",
    };
  }
  revalidatePath("/match");
  return { matched: data === true };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marca como vistos os matches que a pessoa acabou de ver ("Deu match!" de quem não estava no celular). */
export async function markMatchesSeen(itemIds: string[]): Promise<{ error?: string }> {
  if (!Array.isArray(itemIds) || itemIds.length > 100 || !itemIds.every((id) => typeof id === "string" && UUID.test(id))) {
    return { error: "Lista inválida." };
  }
  if (itemIds.length === 0) return {};
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_matches_seen", { p_item_ids: itemIds });
  if (error) return { error: "Algo deu errado. Tente de novo." };
  revalidatePath("/");
  revalidatePath("/match");
  return {};
}
