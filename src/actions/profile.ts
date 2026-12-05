"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/routing";
import { onboardingSchema } from "@/lib/validation";

export type FormState = { error?: string };

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse({
    display_name: formData.get("display_name"),
    icon: formData.get("icon"),
    color: formData.get("color"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, onboarded_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) return { error: "Não foi possível salvar. Tente de novo." };

  redirect(safeNext(formData.get("next")?.toString()));
}
