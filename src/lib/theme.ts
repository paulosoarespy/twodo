// Tema por usuário, com a mesma regra de escala usada no Figma (docs/brand/theme.ts).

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

export const PALETTE = PROFILE_COLORS.map((c) => c.hex) as [
  (typeof PROFILE_COLORS)[number]["hex"],
  ...(typeof PROFILE_COLORS)[number]["hex"][],
];

export const DEFAULT_COLOR = "#2563EB";

export type ScaleStep = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

// t > 0 mistura com branco, t < 0 mistura com preto (mesmos valores do Figma).
const STEPS: Record<ScaleStep, number> = {
  50: 0.94, 100: 0.88, 200: 0.74, 300: 0.55, 400: 0.3,
  500: 0, 600: -0.14, 700: -0.3, 800: -0.46, 900: -0.62,
};

const HEX = /^#[0-9A-Fa-f]{6}$/;
type RGB = [number, number, number];

const toRgb = (hex: string): RGB =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB) =>
  "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
// Mistura em 0–1, como o Figma; assim o arredondamento bate com docs/brand/tokens.css.
const mix = (a: RGB, b: RGB, t: number): RGB =>
  a.map((v, i) => ((v / 255) * (1 - t) + (b[i] / 255) * t) * 255) as RGB;

const valid = (color: string | null | undefined): string =>
  color && HEX.test(color) ? color : DEFAULT_COLOR;

export function colorScale(base: string): Record<ScaleStep, string> {
  const rgb = toRgb(valid(base));
  return Object.fromEntries(
    Object.entries(STEPS).map(([k, t]) => [
      Number(k),
      toHex(t >= 0 ? mix(rgb, [255, 255, 255], t) : mix(rgb, [0, 0, 0], -t)),
    ]),
  ) as Record<ScaleStep, string>;
}

/**
 * CSS variables da cor do usuário. Inclui os semânticos (`--primary`…) porque
 * `var(--user-500)` declarado em `:root` não acompanha a escala trocada num elemento filho.
 */
export function userThemeStyle(color: string | null | undefined): Record<string, string> {
  const s = colorScale(valid(color));
  const scale = Object.fromEntries(
    (Object.keys(STEPS) as unknown as ScaleStep[]).map((k) => [`--user-${k}`, s[k]]),
  );
  return {
    ...scale,
    "--primary": s[500],
    "--primary-soft": s[100],
    "--primary-strong": s[700],
    "--ring": s[500],
  };
}

/** Cor de um autor (visita, nota): sempre a cor DELE; sem cor, cai no primário. */
export function authorColor(color: string | null | undefined): string {
  return color && HEX.test(color) ? colorScale(color)[500] : "var(--primary)";
}

/** Cores de um momento a dois (Deu match, Agora é a dois): o 100 e o 500 de cada pessoa. */
export function coupleStyle(
  a: string | null | undefined,
  b: string | null | undefined,
): Record<"--a-100" | "--a-500" | "--b-100" | "--b-500", string> {
  const sa = colorScale(valid(a));
  const sb = colorScale(valid(b));
  return { "--a-100": sa[100], "--a-500": sa[500], "--b-100": sb[100], "--b-500": sb[500] };
}
