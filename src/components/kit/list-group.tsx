import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Lista agrupada estilo iOS. */
export function ListGroup({ label, children, className }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mx-5 flex flex-col gap-2", className)}>
      {label && <h2 className="text-legenda px-4 text-muted-foreground uppercase">{label}</h2>}
      <ul className="overflow-hidden rounded-card bg-card shadow-soft [&>li+li>*]:border-t [&>li+li>*]:border-line">
        {children}
      </ul>
    </section>
  );
}

/** Linha de 52 px; divisória com recuo de 16 vem do grupo. */
export function ListRow({
  href,
  title,
  value,
  icon: Icon,
  destructive,
  trailing,
}: {
  href?: string;
  title: string;
  value?: ReactNode;
  icon?: LucideIcon;
  destructive?: boolean;
  trailing?: ReactNode;
}) {
  const inner = (
    <>
      {Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />}
      <span className="text-body flex-1 truncate">{title}</span>
      {value != null && <span className="text-body text-muted-foreground">{value}</span>}
      {trailing}
      {href && <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />}
    </>
  );
  const cls = cn("ml-4 flex min-h-[52px] items-center gap-3 pr-4", destructive && "text-destructive");
  return (
    <li>
      {href ? (
        <Link data-slot="list-row" href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <div data-slot="list-row" className={cls}>
          {inner}
        </div>
      )}
    </li>
  );
}
