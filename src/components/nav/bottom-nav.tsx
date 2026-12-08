"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Film, House, Sparkles, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "/" | "/filmes" | "/restaurantes" | "/experiencias";

const LINKS: { href: Tab; label: string; icon: typeof House }[] = [
  { href: "/", label: "Início", icon: House },
  { href: "/filmes", label: "Filmes", icon: Film },
  { href: "/restaurantes", label: "Restaurantes", icon: UtensilsCrossed },
  { href: "/experiencias", label: "Experiências", icon: Sparkles },
];

const under = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Aba acesa para a rota. Viagens entra pela Home, então acende Início. */
export function activeTab(pathname: string): Tab | null {
  if (pathname === "/" || under(pathname, "/viagens")) return "/";
  for (const { href } of LINKS) if (href !== "/" && under(pathname, href)) return href;
  return null;
}

export function BottomNav() {
  const active = activeTab(usePathname());
  return (
    <nav
      aria-label="Principal"
      className="glass shadow-soft fixed inset-x-4 z-10 mx-auto max-w-md rounded-full p-1"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 8px)" }}
    >
      <ul className="flex h-11">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const on = active === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-label={label}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center justify-center rounded-full",
                  on ? "bg-primary-soft text-primary-strong" : "text-foreground",
                )}
              >
                <Icon className="size-[22px]" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
