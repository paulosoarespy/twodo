import Link from "next/link";
import { Film, Plane, Sparkles, UtensilsCrossed, type LucideIcon } from "lucide-react";

type Counts = { movie: number; restaurant: number; experience: number; trip: number };

const ITEMS: { key: keyof Counts; href: string; label: string; icon: LucideIcon; cls: string }[] = [
  { key: "movie", href: "/filmes", label: "Filmes", icon: Film, cls: "bg-cat-filmes-suave text-cat-filmes" },
  { key: "restaurant", href: "/restaurantes", label: "Restaurantes", icon: UtensilsCrossed, cls: "bg-cat-restaurantes-suave text-cat-restaurantes" },
  { key: "experience", href: "/experiencias", label: "Experiências", icon: Sparkles, cls: "bg-cat-experiencias-suave text-cat-experiencias" },
  { key: "trip", href: "/viagens", label: "Viagens", icon: Plane, cls: "bg-cat-viagens-suave text-cat-viagens" },
];

/** Atalhos 2×2 para as frentes, com o tamanho da fila de cada uma. */
export function Shortcuts({ counts }: { counts: Counts }) {
  return (
    <nav aria-label="Frentes" className="grid grid-cols-2 gap-3 px-5">
      {ITEMS.map(({ key, href, label, icon: Icon, cls }) => (
        <Link key={key} href={href} className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-soft">
          <span className={`flex size-9 items-center justify-center rounded-xl ${cls}`}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-body-strong">{label}</span>
            <span className="text-meta text-muted-foreground">
              {key === "trip" ? `${counts.trip} planejadas` : `${counts[key]} na fila`}
            </span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
