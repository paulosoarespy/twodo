import { revalidatePath } from "next/cache";

export type ItemKind = "restaurant" | "movie" | "experience";

/** Rota da frente de um item. */
export function kindPath(kind: string | null | undefined): "/filmes" | "/restaurantes" | "/experiencias" {
  if (kind === "movie") return "/filmes";
  if (kind === "experience") return "/experiencias";
  return "/restaurantes";
}

/** Revalida a frente do item e a home (recomendação, contagens). */
export function revalidateKind(kind: string | null | undefined): void {
  revalidatePath(kindPath(kind), "layout");
  revalidatePath("/");
}

/** Revalida as viagens e a home. */
export function revalidateTrips(): void {
  revalidatePath("/viagens", "layout");
  revalidatePath("/");
}
