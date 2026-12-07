import type { DeckItem } from "@/components/match/swipe-deck";

export type MatchKind = "movie" | "restaurant" | "experience";
export const MATCH_KINDS: { key: MatchKind; label: string }[] = [
  { key: "movie", label: "Filmes" },
  { key: "restaurant", label: "Restaurantes" },
  { key: "experience", label: "Experiências" },
];

export function parseMatchKind(v: string | string[] | undefined): MatchKind {
  return v === "restaurant" || v === "experience" ? v : "movie";
}

type ItemLike = { id: string; title: string; image_url: string | null; kind: string; metadata: unknown };

/** Card do deck: subtítulo por tipo (ano e gêneros do filme, categoria do restaurante, local da experiência). */
export function toDeckItem(item: ItemLike): DeckItem {
  const m = (item.metadata ?? {}) as Record<string, unknown>;
  let subtitle: string | null = null;
  if (item.kind === "movie") {
    const parts = [m.year ? String(m.year) : null, Array.isArray(m.genres) && m.genres.length ? m.genres.join(", ") : null];
    subtitle = parts.filter(Boolean).join(" · ") || null;
  } else if (item.kind === "restaurant") {
    subtitle = typeof m.category === "string" && m.category ? m.category : null;
  } else if (item.kind === "experience") {
    subtitle = typeof m.place === "string" && m.place ? m.place : null;
  }
  return { id: item.id, title: item.title, image_url: item.image_url, subtitle };
}
