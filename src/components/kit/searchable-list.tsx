"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SearchField } from "./search-field";

type Searchable = { id: string; title: string; node?: ReactNode };

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * Busca estilo iOS sobre todos os itens da frente. Sem busca, mostra `children`
 * (o conteúdo da aba). Cada item vem já renderizado em `node` (do servidor) ou via `render`.
 */
export function SearchableList<T extends Searchable>({
  items,
  placeholder,
  render,
  layout,
  children,
}: {
  items: T[];
  placeholder: string;
  render?: (item: T) => ReactNode;
  layout: "grid" | "list";
  children?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const term = fold(q.trim());
  const found = term ? items.filter((i) => fold(i.title).includes(term)) : [];

  return (
    <>
      <div className="px-5">
        <SearchField value={q} onChange={setQ} placeholder={placeholder} label={placeholder} />
      </div>
      {!term ? (
        children
      ) : found.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <p className="text-body">Nada com “{q.trim()}”</p>
          <button type="button" onClick={() => setQ("")} className="text-body-strong text-primary-strong">
            Limpar busca
          </button>
        </div>
      ) : (
        <ul className={cn("px-5", layout === "grid" ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3")}>
          {found.map((i) => (
            <li key={i.id}>{render ? render(i) : i.node}</li>
          ))}
        </ul>
      )}
    </>
  );
}
