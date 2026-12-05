export type RouteState = { signedIn: boolean; onboarded: boolean; hasSpace: boolean };

const ENTRY_PATHS = ["/login", "/onboarding", "/espaco"];

function withNext(base: string, path: string): string {
  return `${base}?next=${encodeURIComponent(path)}`;
}

/** Para onde o usuário deve ir a partir de `path`, ou `null` se pode ficar. */
export function resolveDestination(state: RouteState, path: string): string | null {
  const isAuthPath = path === "/login" || path.startsWith("/auth/");
  const isInvite = path.startsWith("/convite/");

  if (!state.signedIn) return isAuthPath ? null : withNext("/login", path);
  if (!state.onboarded) return path === "/onboarding" ? null : withNext("/onboarding", path);
  if (!state.hasSpace) return path === "/espaco" || isInvite ? null : "/espaco";
  return ENTRY_PATHS.includes(path) ? "/" : null;
}

/** Aceita só caminhos internos, para não virar redirecionamento aberto. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  return next;
}
