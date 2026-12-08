import { cn } from "@/lib/utils";

/** Indicador de passos do onboarding: barra ativa de 28 px, inativa de 12 px. */
export function Steps({ current, total }: { current: number; total: number }) {
  return (
    <div role="img" aria-label={`Passo ${current} de ${total}`} className="flex gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("h-1.5 rounded-full", i + 1 === current ? "w-7 bg-primary" : "w-3 bg-line")} />
      ))}
    </div>
  );
}
