import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { fetchMembers, type Member } from "@/lib/members";
import { timed } from "@/lib/timing";
import type { Database } from "@/types/database";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Space = Database["public"]["Tables"]["spaces"]["Row"];

export type SessionState = {
  userId: string | null;
  profile: Profile | null;
  space: Space | null;
  members: Member[];
  signedIn: boolean;
  onboarded: boolean;
  hasSpace: boolean;
};

/** Usuário logado, perfil, espaço e membros. Uma consulta por requisição (cache). */
export const getSessionState = cache(async (): Promise<SessionState> => {
  // Sessão é sempre por requisição; o client do Supabase lê o relógio (expiração do token).
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await timed("session getUser", () => supabase.auth.getUser());

  if (!user) {
    return {
      userId: null,
      profile: null,
      space: null,
      members: [],
      signedIn: false,
      onboarded: false,
      hasSpace: false,
    };
  }

  const [{ data: profile }, { data: membership }] = await timed("session profile+membership", () => Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("space_members")
      .select("spaces(*)")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]));

  const space = (membership?.spaces as Space | null) ?? null;
  const members = space ? await timed("session members", () => fetchMembers(supabase, space.id)) : [];

  return {
    userId: user.id,
    profile: profile ?? null,
    space,
    members,
    signedIn: true,
    onboarded: Boolean(profile?.onboarded_at),
    hasSpace: Boolean(space),
  };
});
