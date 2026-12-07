"use client";

import { useState, useTransition } from "react";
import { addMovie } from "@/actions/movies";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MovieResult } from "@/lib/movie-types";
import { MoviePoster } from "@/components/movies/movie-poster";
import { ManualMovieForm } from "@/components/movies/manual-movie-form";
import { TmdbAttribution } from "@/components/movies/tmdb-attribution";

const UNAVAILABLE = "Busca indisponível agora. Cadastre manualmente.";

export function MovieSearch({ manual = false }: { manual?: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(manual);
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
      const res = await fetch(`/api/movies/search?q=${encodeURIComponent(q)}`);
      const body = (await res.json()) as { results?: MovieResult[]; error?: string };
      if (!res.ok) {
        setError(body.error ?? UNAVAILABLE);
        if (res.status === 503) setShowManual(true);
      } else setResults(body.results ?? []);
    } catch {
      setError(UNAVAILABLE);
      setShowManual(true);
    } finally {
      setLoading(false);
    }
  }

  function add(movie: MovieResult, status: "want" | "done") {
    startAdding(async () => {
      const r = await addMovie(Number(movie.external_id), status);
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSearch} role="search" className="flex gap-2">
        <Input
          type="search"
          aria-label="Buscar filme"
          placeholder="Nome do filme"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" disabled={loading}>
          Buscar
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {results?.length === 0 && <p className="text-sm text-muted-foreground">Nada encontrado.</p>}

      {results && results.length > 0 && (
        <ul className="flex flex-col gap-3">
          {results.map((m) => {
            const info = [m.metadata.year, m.metadata.genres.join(", ")].filter(Boolean).join(" · ");
            return (
              <li key={m.external_id} className="flex gap-3 rounded-xl bg-card p-4">
                <MoviePoster src={m.image_url} className="w-16" sizes="64px" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-medium">{m.title}</p>
                  {info && <p className="truncate text-xs text-muted-foreground">{info}</p>}
                  <div className="mt-1 flex gap-2">
                    <Button size="sm" disabled={adding} onClick={() => add(m, "want")}>
                      Quero assistir
                    </Button>
                    <Button size="sm" variant="outline" disabled={adding} onClick={() => add(m, "done")}>
                      Já assisti
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {showManual ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Cadastrar manualmente</h2>
          <ManualMovieForm defaultTitle={query.trim()} />
        </section>
      ) : (
        <button type="button" onClick={() => setShowManual(true)} className="self-start text-sm underline">
          Cadastrar manualmente
        </button>
      )}
      <TmdbAttribution />
    </div>
  );
}
