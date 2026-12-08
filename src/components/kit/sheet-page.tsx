import { X } from "lucide-react";
import type { ReactNode } from "react";
import { GlassIconLink } from "./glass-icon-link";

/** Página com cara de folha: título e "fechar" de vidro no lugar do voltar. */
export function SheetPage({ title, closeHref, children }: { title: string; closeHref: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pb-4 pt-[calc(env(safe-area-inset-top)+16px)]">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-title-2">{title}</h1>
        <GlassIconLink href={closeHref} label="Fechar" icon={X} />
      </header>
      {children}
    </main>
  );
}
