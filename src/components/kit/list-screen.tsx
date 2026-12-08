import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { GlassIconLink } from "./glass-icon-link";
import { LargeTitle } from "./large-title";

/** Moldura das listas v2: título grande com "+" de vidro e o conteúdo com 36 px entre seções. */
export function ListScreen({ title, addHref, addLabel, children }: { title: string; addHref: string; addLabel: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 pb-4">
      <LargeTitle title={title} action={<GlassIconLink href={addHref} label={addLabel} icon={Plus} />} />
      {children}
    </main>
  );
}

/** Seções da aba, com o espaço de 36 px entre elas. */
export function TabBody({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-9 pt-4">{children}</div>;
}

/** Grade de 2 colunas para as abas sem prateleiras. */
export function CardGrid({ children }: { children: ReactNode }) {
  return <ul className="grid grid-cols-2 gap-3 px-5">{children}</ul>;
}
