"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/routing";
import { onboardingSchema } from "@/lib/validation";

export type FormState = { error?: string };

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse({
    display_name: formData.get("display_name"),
    shape: formData.get("shape"),
    color: formData.get("color"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  // No /perfil a pessoa já passou pelo onboarding: não mexe em onboarded_at.
  const isProfile = formData.get("mode") === "profile";
  const { error } = await supabase
    .from("profiles")
    .update(isProfile ? parsed.data : { ...parsed.data, onboarded_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) return { error: "Não foi possível salvar. Tente de novo." };

  redirect(isProfile ? "/" : safeNext(formData.get("next")?.toString()));
}
