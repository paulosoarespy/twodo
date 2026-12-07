import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = { tags: string[]; active?: string; basePath: string; params?: Record<string, string> };

/** Chips de filtro por tag; os links mantêm os outros parâmetros (ex.: aba). */
export function TagFilter({ tags, active, basePath, params = {} }: Props) {
  if (tags.length === 0) return null;
  const href = (tag?: string) => {
    const q = new URLSearchParams(params);
    if (tag) q.set("tag", tag);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const chip = (selected: boolean) =>
    cn(
      "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold",
      selected ? "bg-primary text-primary-foreground" : "bg-neutro-100 text-neutro-900",
    );
  return (
    <nav aria-label="Filtrar por tag" className="-mx-4 flex gap-1.5 overflow-x-auto px-4">
      <Link href={href()} className={chip(!active)} aria-current={!active ? "true" : undefined}>
        Todas
      </Link>
      {tags.map((t) => (
        <Link key={t} href={href(t)} className={chip(active === t)} aria-current={active === t ? "true" : undefined}>
          {t}
        </Link>
      ))}
    </nav>
  );
}
