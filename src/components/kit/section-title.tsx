import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Título de seção; com `href`, vira link com chevron. */
export function SectionTitle({ title, href }: { title: string; href?: string }) {
  if (!href) return <h2 className="text-title-3 px-5">{title}</h2>;
  return (
    <h2 className="text-title-3 px-5">
      <Link href={href} className="inline-flex items-center gap-1">
        {title}
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
      </Link>
    </h2>
  );
}
