export type ItemKind = "restaurant" | "movie" | "experience";

/** Rota da frente de um item. Sem dependência de servidor: serve a componentes de cliente. */
export function kindPath(kind: string | null | undefined): "/filmes" | "/restaurantes" | "/experiencias" {
  if (kind === "movie") return "/filmes";
  if (kind === "experience") return "/experiencias";
  return "/restaurantes";
}
const ENTRY_SEGMENT: Record<ItemKind, string> = { restaurant: "visitas", movie: "sessoes", experience: "registros" };

/** Rota da tela de uma visita (sessão, registro): `/restaurantes/<item>/visitas/<visita>`. */
export function entryPath(kind: string | null | undefined, itemId: string, entryId: string): string {
  const k: ItemKind = kind === "movie" || kind === "experience" ? kind : "restaurant";
  return `${kindPath(k)}/${itemId}/${ENTRY_SEGMENT[k]}/${entryId}`;
}
