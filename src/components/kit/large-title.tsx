import type { ReactNode } from "react";

/** Cabeçalho de lista: título grande e uma ação de vidro à direita. */
export function LargeTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+16px)]">
      <h1 className="text-title-1">{title}</h1>
      {action}
    </header>
  );
}
