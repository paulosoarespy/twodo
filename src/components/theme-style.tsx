import { getSessionState } from "@/lib/profile";
import { userThemeStyle } from "@/lib/theme";

/** Injeta a escala da cor do usuário logado em `:root`. Renderiza dentro de <Suspense>. */
export async function ThemeStyle() {
  const { profile } = await getSessionState();
  if (!profile?.color) return null;

  const vars = Object.entries(userThemeStyle(profile.color))
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return <style>{`:root{${vars}}`}</style>;
}
