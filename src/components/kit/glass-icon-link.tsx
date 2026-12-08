import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Botão redondo de vidro (50 px) que é um link. */
export function GlassIconLink({
  href,
  label,
  icon: Icon,
  className,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "glass flex size-[50px] shrink-0 items-center justify-center rounded-full text-foreground transition-opacity duration-100 active:opacity-80",
        className,
      )}
    >
      <Icon className="size-[22px]" aria-hidden="true" />
    </Link>
  );
}
