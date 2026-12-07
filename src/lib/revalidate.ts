import { revalidatePath } from "next/cache";

import { kindPath } from "./kind-path";

export { kindPath, type ItemKind } from "./kind-path";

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
