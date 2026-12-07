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
