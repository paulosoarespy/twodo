"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAllowedAvatarUrl, ownAvatarPath } from "@/lib/avatar-url";
import { getSupabaseEnv } from "@/lib/env";
import { PHOTO_BUCKET } from "@/lib/items";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { error?: string };

const GENERIC = "Não foi possível concluir. Tente de novo.";

async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}

/** Forma (padrão) ou foto: a do Google ou a enviada para avatars/<uid>/avatar.webp. */
export async function saveAvatar(kind: "shape" | "photo", url?: string | null): Promise<SettingsState> {
  const { supabase, userId } = await currentUserId();
  if (kind !== "shape" && kind !== "photo") return { error: GENERIC };
  if (kind === "photo" && (!url || !isAllowedAvatarUrl(url, userId, getSupabaseEnv().url))) {
    return { error: "Foto inválida." };
  }
  const patch = kind === "photo" ? { avatar_kind: kind, avatar_url: url! } : { avatar_kind: kind };
  const { data, error } = await supabase.from("profiles").update(patch).eq("id", userId).select("id").maybeSingle();
  if (error || !data) return { error: GENERIC };
  revalidatePath("/", "layout");
  return {};
}

/** Copia as fotos das visitas para a pasta do espaço novo. Quem saiu já não lê a pasta antiga. */
async function copyPhotos(rows: { old_path: string | null; new_path: string | null }[]) {
  const pairs = rows.filter((r): r is { old_path: string; new_path: string } => Boolean(r.old_path && r.new_path));
  if (pairs.length === 0) return;
  const admin = createAdminClient();
  for (const p of pairs) {
    const { error } = await admin.storage.from(PHOTO_BUCKET).copy(p.old_path, p.new_path);
    // A saída não volta atrás por uma foto: a visita fica sem ela.
    if (error) console.error(`[settings] foto não copiada ${p.old_path}: ${error.message}`);
  }
}

async function leave(target: string): Promise<SettingsState> {
  const { supabase } = await currentUserId();
  const { data, error } = await supabase.rpc("leave_space", { p_user: target });
  if (error) {
    if (error.message.includes("forbidden")) return { error: "Só quem criou o espaço pode remover o par." };
    if (error.message.includes("alone_in_space")) return { error: "Você está sozinho no espaço." };
    return { error: GENERIC };
  }
  await copyPhotos(data ?? []);
  revalidatePath("/", "layout");
  return {};
}

/** Sai do espaço levando uma cópia do que criou para um espaço novo. */
export async function leaveSpace(): Promise<SettingsState> {
  const { userId } = await currentUserId();
  const result = await leave(userId);
  if (result.error) return result;
  redirect("/");
}

/** Só a dona: tira o par do espaço (ele leva a cópia do que criou). */
export async function removePartner(partnerId: string): Promise<SettingsState> {
  const result = await leave(partnerId);
  if (result.error) return result;
  redirect("/configuracoes");
}

/** Apaga a conta. O conteúdo fica no espaço como "ex-membro"; a posse passa para o outro. */
export async function deleteAccount(confirm: string): Promise<SettingsState> {
  if (confirm.trim().toLowerCase() !== "apagar") return { error: 'Digite "apagar" para confirmar.' };
  const { supabase, userId } = await currentUserId();
  const admin = createAdminClient();

  const { data: member } = await admin.from("space_members").select("space_id").eq("user_id", userId).maybeSingle();
  if (member) {
    // Tem de rodar antes do deleteUser: spaces.created_by apaga o espaço inteiro em cascata.
    const { error } = await admin.rpc("leave_space", { p_user: userId, p_copy: false });
    if (error) return { error: GENERIC };
  }
  await admin.storage.from("avatars").remove([ownAvatarPath(userId)]);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { error: GENERIC };
  await supabase.auth.signOut();
  redirect("/login");
}
