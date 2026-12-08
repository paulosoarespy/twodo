import { Film, Plane, Sparkles, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type CategoryKind = "movie" | "restaurant" | "experience" | "trip";

const CATS: Record<CategoryKind, { label: string; icon: LucideIcon; cls: string }> = {
  movie: { label: "Filmes", icon: Film, cls: "bg-cat-filmes-suave text-cat-filmes" },
  restaurant: { label: "Restaurantes", icon: UtensilsCrossed, cls: "bg-cat-restaurantes-suave text-cat-restaurantes" },
  experience: { label: "Experiências", icon: Sparkles, cls: "bg-cat-experiencias-suave text-cat-experiencias" },
  trip: { label: "Viagens", icon: Plane, cls: "bg-cat-viagens-suave text-cat-viagens" },
};

/** Etiqueta da frente, nas cores da categoria. */
export function CategoryChip({ kind, className }: { kind: CategoryKind; className?: string }) {
  const { label, icon: Icon, cls } = CATS[kind];
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-legenda", cls, className)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
