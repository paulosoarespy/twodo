import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { toShape, type AvatarShape } from "@/lib/avatar-shapes";
import { authorColor } from "@/lib/theme";

export type Member = {
  id: string;
  display_name: string | null;
  shape: AvatarShape;
  color: string | null;
  avatar_kind?: "shape" | "photo" | null;
  avatar_url?: string | null;
  /** Autor que saiu do espaço ou apagou a conta: cinza, sem nome. */
  ex?: boolean;
};

/** Quem saiu do espaço ou apagou a conta. Nunca leva o nome nem a cor de antes. */
export const EX_MEMBER: Member = { id: "ex", display_name: "Ex-membro", shape: "hexagono", color: null, ex: true };

/** O membro atual com esse id, ou o ex-membro (também para autor nulo). */
export function authorOf(id: string | null | undefined, members: Member[]): Member {
  return (id && members.find((m) => m.id === id)) || EX_MEMBER;
}

/** Cor de um autor: a dele, ou cinza para ex-membro. */
export function memberColor(m: Member): string {
  return m.ex ? "var(--neutro-400)" : authorColor(m.color);
}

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
    .select("id, display_name, shape, color, avatar_kind, avatar_url")
    .in("id", ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return ids.flatMap((id) => {
    const profile = byId.get(id);
    return profile
      ? [{ ...profile, shape: toShape(profile.shape), avatar_kind: profile.avatar_kind as Member["avatar_kind"] }]
      : [];
  });
}
