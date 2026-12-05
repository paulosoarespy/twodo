import "server-only";
import { redirect } from "next/navigation";
import { getSessionState, type SessionState } from "@/lib/profile";
import { resolveDestination } from "@/lib/routing";

/** Carrega a sessão e redireciona se o usuário não deve estar em `path`. */
export async function guard(path: string): Promise<SessionState> {
  const state = await getSessionState();
  const destination = resolveDestination(state, path);
  if (destination) redirect(destination);
  return state;
}
