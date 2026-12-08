import { Children, type ReactNode } from "react";
import { SectionTitle } from "./section-title";

/**
 * Prateleira com rolagem horizontal. Sem itens, não aparece.
 * `py-4 -my-4` deixa a sombra dos cards respirar; só o eixo x corta.
 */
export function Shelf({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  if (Children.count(children) === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle title={title} href={href} />
      <div
        className="-my-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain scroll-px-5 px-5 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ touchAction: "pan-x pan-y" }}
      >
        {Children.map(children, (child) => <div className="shrink-0 snap-start">{child}</div>)}
      </div>
    </section>
  );
}
