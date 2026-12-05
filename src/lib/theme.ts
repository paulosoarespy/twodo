import type { CSSProperties } from "react";

export const PALETTE = [
  "#2563EC",
  "#FF97D2",
  "#16A34A",
  "#F97316",
  "#9333EA",
  "#DC2626",
  "#0D9488",
  "#CA8A04",
] as const;

export const DEFAULT_COLOR = "#2563EC";

const LIGHT_FOREGROUND = "oklch(0.985 0 0)";
const DARK_FOREGROUND = "oklch(0.205 0 0)";
const HEX = /^#[0-9A-Fa-f]{6}$/;

export type ThemeVars = {
  "--primary": string;
  "--primary-foreground": string;
};

function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function parseHex(hex: string): [number, number, number] {
  const valid = HEX.test(hex) ? hex : DEFAULT_COLOR;
  return [1, 3, 5].map((i) => toLinear(parseInt(valid.slice(i, i + 2), 16))) as [
    number,
    number,
    number,
  ];
}

function toOklch([r, g, b]: [number, number, number]): string {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(A * A + B * B);
  // Cinzas não têm matiz; evita ruído numérico virar um ângulo qualquer.
  const H = C < 1e-4 ? 0 : (Math.atan2(B, A) * 180) / Math.PI + (B < 0 ? 360 : 0);
  const chroma = C < 1e-4 ? 0 : C;

  return `oklch(${L.toFixed(3)} ${chroma.toFixed(3)} ${H.toFixed(3)})`;
}

function contrast(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/** Converte a cor do usuário nas variáveis CSS usadas pelo shadcn. */
export function themeVars(hex: string): ThemeVars {
  const rgb = parseHex(hex);
  const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  // Luminância relativa de oklch(0.985 0 0) ≈ 0.955 e de oklch(0.205 0 0) ≈ 0.0086.
  const light = contrast(luminance, 0.955);
  const dark = contrast(luminance, 0.0086);

  return {
    "--primary": toOklch(rgb),
    "--primary-foreground": light >= dark ? LIGHT_FOREGROUND : DARK_FOREGROUND,
  };
}

export function getThemeStyle(color: string | null | undefined): CSSProperties {
  return themeVars(color ?? DEFAULT_COLOR) as CSSProperties;
}
