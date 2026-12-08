"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { spaceErrorMessage } from "@/lib/space-errors";

export type SpaceFormState = { error?: string };

export async function createSpace(
  _prev: SpaceFormState,
  formData: FormData,
): Promise<SpaceFormState> {
  const name = formData.get("name")?.toString().trim().slice(0, 60) || undefined;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_space", { p_name: name });
  if (error) return { error: spaceErrorMessage(error) };
  redirect("/convidar");
}

export async function joinSpace(
  _prev: SpaceFormState,
  formData: FormData,
): Promise<SpaceFormState> {
  const code = formData.get("code")?.toString() ?? "";
  if (!code.trim()) return { error: "Digite o código do convite." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_space", { p_code: code });
  if (error) return { error: spaceErrorMessage(error) };
  redirect("/");
}
