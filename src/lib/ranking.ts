import { formatScore } from "@/lib/ratings";

export type Tier = "top" | "otimo" | "bom" | "ok" | "evitar";

export const TIER_LABEL: Record<Tier, string> = {
  top: "Top",
  otimo: "Ótimo",
  bom: "Bom",
  ok: "Ok",
  evitar: "Evitar",
};

const ORDER: Tier[] = ["top", "otimo", "bom", "ok", "evitar"];

export function tierFor(score: number): Tier {
  if (score >= 4.5) return "top";
  if (score >= 4.0) return "otimo";
  if (score >= 3.0) return "bom";
  if (score >= 2.0) return "ok";
  return "evitar";
}

/** "+0,3 vs Google", "−0,5 vs Google", "= Google" ou `null` sem nota do Google. */
export function googleDiff(score: number, google: number | null | undefined): string | null {
  if (google == null) return null;
  const diff = Math.round((score - google) * 10) / 10;
  if (diff === 0) return "= Google";
  return `${diff > 0 ? "+" : "−"}${formatScore(Math.abs(diff))} vs Google`;
}

export function groupByTier<T extends { score: number }>(items: T[]): { tier: Tier; items: T[] }[] {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  return ORDER.map((tier) => ({ tier, items: sorted.filter((i) => tierFor(i.score) === tier) })).filter(
    (g) => g.items.length > 0,
  );
}
