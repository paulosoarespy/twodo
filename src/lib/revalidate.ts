import { revalidatePath } from "next/cache";

export type ItemKind = "restaurant" | "movie";

/** Rota da frente de um item. */
export function kindPath(kind: string | null | undefined): "/filmes" | "/restaurantes" {
  return kind === "movie" ? "/filmes" : "/restaurantes";
}

/** Revalida a frente do item e a home (recomendação, contagens). */
export function revalidateKind(kind: string | null | undefined): void {
  revalidatePath(kindPath(kind), "layout");
  revalidatePath("/");
}
