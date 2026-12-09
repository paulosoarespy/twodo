"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addPlace } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/kit/search-field";
import { formatRating } from "@/lib/format";
import type { PlaceResult } from "@/lib/places/types";
import { PlacePlaceholder } from "@/components/restaurants/place-placeholder";
import { readNear, requestNear } from "@/lib/places/near-client";

type Status = "want" | "done";

/** `attribution`: crédito exigido pelo provedor de busca (ex.: "Dados © OpenStreetMap"). */
export function PlaceSearch({ attribution = null }: { attribution?: string | null }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [adding, startAdding] = useTransition();

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    setResults(null);
    if (q.length < 2) {
      setError("Digite pelo menos 2 letras.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const near = readNear();
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}${near ? `&near=${encodeURIComponent(near)}` : ""}`);
      const body = (await res.json()) as { results?: PlaceResult[]; error?: string };
      if (!res.ok) setError(body.error ?? "Busca indisponível agora. Cadastre manualmente.");
      else setResults(body.results ?? []);
    } catch {
      setError("Busca indisponível agora. Cadastre manualmente.");
    } finally {
      setLoading(false);
    }
  }

  function onChange(value: string) {
    setQuery(value);
    // Campo vazio (o "x" ou apagar tudo): some com os resultados e o aviso antigos.
    if (!value.trim()) {
      setResults(null);
      setError(null);
    }
  }

  function add(place: PlaceResult, status: Status) {
    startAdding(async () => {
      const r = await addPlace(place, status);
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSearch} role="search" className="flex gap-2">
        <SearchField value={query} onChange={onChange} onFocus={requestNear} label="Buscar restaurante" placeholder="Nome do restaurante" className="flex-1" />
        <Button type="submit" disabled={loading}>
          Buscar
        </Button>
      </form>

      {error && (
        <div role="alert" className="flex flex-col gap-1 text-sm">
          <p className="text-destructive">{error}</p>
          <Link href="/restaurantes/novo?manual=1" className="underline">
            Cadastrar manualmente
          </Link>
        </div>
      )}

      {results?.length === 0 && (
        <p className="text-sm text-muted-foreground">Nada encontrado.</p>
      )}

      {results && results.length > 0 && (
        <ul className="flex flex-col gap-3">
          {results.map((p) => (
            <li key={p.external_id} className="flex gap-3 rounded-xl bg-card p-4">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt="" className="size-16 shrink-0 rounded-md object-cover" />
              ) : (
                <PlacePlaceholder className="size-16" />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="font-medium">{p.title}</p>
                {p.metadata.category && (
                  <p className="truncate text-xs text-muted-foreground">{p.metadata.category}</p>
                )}
                {p.metadata.address && (
                  <p className="truncate text-xs text-muted-foreground">{p.metadata.address}</p>
                )}
                {p.metadata.google_rating != null && (
                  <p className="text-xs">
                    Google <span className="font-medium">{formatRating(p.metadata.google_rating)}</span>
                  </p>
                )}
                <div className="mt-1 flex gap-2">
                  <Button size="sm" disabled={adding} onClick={() => add(p, "want")}>
                    Quero ir
                  </Button>
                  <Button size="sm" variant="outline" disabled={adding} onClick={() => add(p, "done")}>
                    Já fomos
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Link href="/restaurantes/novo?manual=1" className="text-sm underline">
        Cadastrar manualmente
      </Link>
      {attribution && <p className="text-xs text-muted-foreground">{attribution}</p>}
    </div>
  );
}
