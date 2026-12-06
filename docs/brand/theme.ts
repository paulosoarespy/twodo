// TwoDo — tema por usuário.
// Gera a escala da cor escolhida no onboarding com a mesma regra usada no Figma
// e devolve as CSS variables que o layout raiz injeta no <html>.

export const PROFILE_COLORS = [
  { name: "Azul", hex: "#2563EB" },
  { name: "Rosa", hex: "#FF2FD0" },
  { name: "Verde", hex: "#12B76A" },
  { name: "Laranja", hex: "#FF7A1A" },
  { name: "Roxo", hex: "#7C3AED" },
  { name: "Amarelo", hex: "#F5B400" },
  { name: "Ciano", hex: "#06AED4" },
  { name: "Vermelho", hex: "#F43F5E" },
] as const;

// t > 0 mistura com branco, t < 0 mistura com preto (mesmos valores do Figma).
const STEPS: Record<number, number> = {
  50: 0.94, 100: 0.88, 200: 0.74, 300: 0.55, 400: 0.3,
  500: 0, 600: -0.14, 700: -0.3, 800: -0.46, 900: -0.62,
};

type RGB = [number, number, number];
const toRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;

export function colorScale(base: string): Record<number, string> {
  const rgb = toRgb(base);
  return Object.fromEntries(
    Object.entries(STEPS).map(([k, t]) => [
      Number(k),
      toHex(t >= 0 ? mix(rgb, [255, 255, 255], t) : mix(rgb, [0, 0, 0], -t)),
    ]),
  );
}

/** CSS variables do usuário logado. Usar em app/(app)/layout.tsx: <html style={userThemeStyle(profile.color)}> */
export function userThemeStyle(color: string): Record<string, string> {
  const s = colorScale(color);
  return {
    "--user-50": s[50],
    "--user-100": s[100],
    "--user-500": s[500],
    "--user-600": s[600],
    "--user-700": s[700],
  };
}

/** Cor de um autor (comentário, visita, nota): sempre a cor DELE, não a do usuário logado. */
export const authorColor = (profileColor: string) => colorScale(profileColor)[500];
