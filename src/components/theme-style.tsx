import { getSessionState } from "@/lib/profile";
import { themeVars, DEFAULT_COLOR } from "@/lib/theme";

/** Injeta a cor do usuário logado como `--primary` em `:root`. Renderiza dentro de <Suspense>. */
export async function ThemeStyle() {
  const { profile } = await getSessionState();
  if (!profile?.color) return null;

  const vars = themeVars(profile.color ?? DEFAULT_COLOR);
  const css = `:root{--primary:${vars["--primary"]};--primary-foreground:${vars["--primary-foreground"]};--ring:${vars["--primary"]}}`;
  return <style>{css}</style>;
}
