export type ItemKind = "restaurant" | "movie" | "experience";

/** Rota da frente de um item. Sem dependência de servidor: serve a componentes de cliente. */
export function kindPath(kind: string | null | undefined): "/filmes" | "/restaurantes" | "/experiencias" {
  if (kind === "movie") return "/filmes";
  if (kind === "experience") return "/experiencias";
  return "/restaurantes";
}