"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeTags } from "@/lib/tags";

export async function setTags(itemId: string, tags: string[]): Promise<{ error?: string }> {
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string")) {
    return { error: "Tags inválidas." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ tags: normalizeTags(tags) })
    .eq("id", itemId)
    .select("id");
  if (error || !data?.length) return { error: "Não foi possível salvar as tags." };
  revalidatePath("/restaurantes", "layout");
  return {};
}
