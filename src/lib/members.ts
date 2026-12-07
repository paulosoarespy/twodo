import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { toShape, type AvatarShape } from "@/lib/avatar-shapes";

export type Member = {
  id: string;
  display_name: string | null;
  shape: AvatarShape;
  color: string | null;
};

/**
 * Membros do espaço com perfil, na ordem em que entraram.
 * Duas consultas: space_members.user_id aponta para auth.users, não para profiles,
 * então o PostgREST não consegue juntar as tabelas numa chamada só.
 */
export async function fetchMembers(
  supabase: SupabaseClient<Database>,
  spaceId: string,
): Promise<Member[]> {
  const { data: rows } = await supabase
    .from("space_members")
    .select("user_id")
    .eq("space_id", spaceId)
    .order("joined_at");
  const ids = (rows ?? []).map((r) => r.user_id);
  if (ids.length === 0) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, shape, color")
    .in("id", ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return ids.flatMap((id) => {
    const profile = byId.get(id);
    return profile ? [{ ...profile, shape: toShape(profile.shape) }] : [];
  });
}
