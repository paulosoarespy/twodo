import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/members";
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
  // getClaims valida o JWT localmente (chaves ES256 do projeto), sem ida ao servidor de Auth.
  const { data: claims } = await timed("session getClaims", () => supabase.auth.getClaims());
  const userId = claims?.claims.sub;

  if (!userId) {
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

  // Perfil, espaço e membros numa consulta só (função session_state, RLS continua valendo).
  const { data } = await timed("session state", async () => supabase.rpc("session_state"));
  const state = (data ?? {}) as { profile?: Profile | null; space?: Space | null; members?: Member[] };
  const profile = state.profile ?? null;
  const space = state.space ?? null;
  const members = state.members ?? [];

  return {
    userId,
    profile,
    space,
    members,
    signedIn: true,
    onboarded: Boolean(profile?.onboarded_at),
    hasSpace: Boolean(space),
  };
});
