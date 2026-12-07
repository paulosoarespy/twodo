"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/lib/profile";
import { itemErrorMessage, type ItemStatus } from "@/lib/items";
import { experienceSchema } from "@/lib/validation";
import { revalidateKind } from "@/lib/revalidate";
import type { ItemFormState } from "@/actions/items";

async function spaceId(): Promise<string> {
  const { space } = await getSessionState();
  if (!space) redirect("/espaco");
  return space.id;
}

/** Experiência é só cadastro manual: título, local e link. */
export async function addExperience(_prev: ItemFormState, formData: FormData): Promise<ItemFormState> {
  const parsed = experienceSchema.safeParse({
    title: formData.get("title") ?? "",
    place: formData.get("place") ?? "",
    link: formData.get("link") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const status: ItemStatus = formData.get("status") === "done" ? "done" : "want";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: await spaceId(),
      kind: "experience",
      status,
      source: "manual",
      title: parsed.data.title,
      metadata: { place: parsed.data.place, link: parsed.data.link },
    })
    .select("id")
    .single();
  if (error) return { error: itemErrorMessage(error, "experience") };
  revalidateKind("experience");
  redirect(`/experiencias/${data.id}`);
}
