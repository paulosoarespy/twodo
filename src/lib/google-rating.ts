export const GOOGLE_RATING_ERROR = "Use uma nota de 0 a 5, com até 1 casa decimal";

/** Nota do Google digitada à mão: vazio → null; 0 a 5 com até 1 casa (vírgula ou ponto). */
export function parseGoogleRating(input: string): number | null | "invalid" {
  const t = input.trim();
  if (!t) return null;
  if (!/^\d(?:[.,]\d)?$/.test(t)) return "invalid";
  const n = Number(t.replace(",", "."));
  return n >= 0 && n <= 5 ? n : "invalid";
}
