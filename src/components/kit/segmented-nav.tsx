import Link from "next/link";
import { cn } from "@/lib/utils";

export type SegmentedItem = { href: string; label: string; current: boolean };

/** Abas segmentadas estilo iOS, feitas de links (a aba vive na URL). */
export function SegmentedNav({ items, label, className }: { items: SegmentedItem[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("flex rounded-full bg-sunken p-1", className)}>
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          scroll={false}
          aria-current={it.current ? "page" : undefined}
          className={cn(
            "flex h-9 flex-1 items-center justify-center rounded-full px-3 text-meta",
            it.current ? "bg-card text-foreground shadow-soft" : "text-muted-foreground",
          )}
        >
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
