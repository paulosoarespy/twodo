"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Suspense, use, useEffect, useRef, useState, useTransition } from "react";
import { quickAddMovie } from "@/actions/movies";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/kit/search-field";
import type { MovieResult } from "@/lib/movie-types";
import { MoviePoster } from "@/components/movies/movie-poster";
import { ManualMovieForm } from "@/components/movies/manual-movie-form";
import { TmdbAttribution } from "@/components/movies/tmdb-attribution";

const UNAVAILABLE = "Busca indisponível agora. Cadastre manualmente.";
const DEBOUNCE_MS = 300;

type Added = { id: string | null; status: "want" | "done" | "listed" };
const ADDED_LABEL: Record<Added["status"], string> = { want: "Na lista", done: "Já vimos", listed: "Na lista" };

/**
 * Busca de filmes: sem texto, mostra "Em alta"; ao digitar (2+ letras), busca depois de
 * 300 ms parado. "Quero ver" / "Já vimos" adicionam sem sair da busca e viram um check.
 * `inList`: filmes do TMDB já no espaço (id do TMDB → id do item).
 * Erro ou falha de rede ao adicionar devolve o botão com o aviso.
 */
export function MovieSearch({
  manual = false,
  inList = {},
  trending = [],
}: {
  manual?: boolean;
  inList?: Record<string, string>;
  /** Lista pronta ou promessa (a página não espera o TMDB para mostrar o campo). */
  trending?: MovieResult[] | Promise<MovieResult[]>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(manual);
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState<Record<string, Added>>(() =>
    Object.fromEntries(Object.entries(inList).map(([tmdbId, id]) => [tmdbId, { id, status: "listed" as const }])),
  );
  const pending = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const [, startAdding] = useTransition();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function run(q: string) {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/movies/search?q=${encodeURIComponent(q)}`);
      const body = (await res.json()) as { results?: MovieResult[]; error?: string };
      if (mine !== seq.current) return; // chegou depois de uma busca mais nova
      if (!res.ok) {
        setResults(null);
        setError(body.error ?? UNAVAILABLE);
        if (res.status === 503) setShowManual(true);
      } else setResults(body.results ?? []);
    } catch {
      if (mine !== seq.current) return;
      setError(UNAVAILABLE);
      setShowManual(true);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }

  function onChange(value: string) {
    setQuery(value);
    if (timer.current) clearTimeout(timer.current);
    const q = value.trim();
    if (q.length < 2) {
      seq.current++; // descarta resposta de busca anterior
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }
    timer.current = setTimeout(() => run(q), DEBOUNCE_MS);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (timer.current) clearTimeout(timer.current);
    const q = query.trim();
    if (q.length < 2) {
      setError("Digite pelo menos 2 letras.");
      return;
    }
    run(q);
  }

  function add(movie: MovieResult, status: "want" | "done", open = false) {
    const key = movie.external_id;
    if (pending.current.has(key) || added[key]) return;
    pending.current.add(key);
    setError(null);
    setAdded((a) => ({ ...a, [key]: { id: null, status } }));
    startAdding(async () => {
      let r: { id?: string; error?: string };
      try {
        r = await quickAddMovie(Number(key), status);
      } catch {
        // Sinal fraco: a action rejeita. Sem isto o erro subiria para a tela de erro.
        r = { error: "Sem conexão. Tente de novo." };
      }
      pending.current.delete(key);
      if (!r.id) {
        setAdded((a) => {
          const rest = { ...a };
          delete rest[key];
          return rest;
        });
        setError(r.error ?? "Algo deu errado. Tente de novo.");
        return;
      }
      setAdded((a) => ({ ...a, [key]: { id: r.id!, status } }));
      if (open) router.push(`/filmes/${r.id}`);
    });
  }

  const typing = query.trim().length > 0;

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSubmit} role="search">
        <SearchField value={query} onChange={onChange} label="Buscar filme" placeholder="Nome do filme" />
      </form>

      {error && (
        <p role="alert" className="text-small text-destructive">
          {error}
        </p>
      )}

      {typing && loading && !results && <p className="text-small text-muted-foreground">Buscando…</p>}
      {typing && results?.length === 0 && <p className="text-small text-muted-foreground">Nada encontrado.</p>}

      {typing ? (
        results && results.length > 0 && <ResultList movies={results} added={added} onAdd={add} />
      ) : (
        <Suspense fallback={null}>
          <Trending trending={trending} added={added} onAdd={add} />
        </Suspense>
      )}

      {showManual ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-title-2">Cadastrar manualmente</h2>
          <ManualMovieForm defaultTitle={query.trim()} />
        </section>
      ) : (
        <button type="button" onClick={() => setShowManual(true)} className="self-start text-small underline">
          Cadastrar manualmente
        </button>
      )}
      <TmdbAttribution />
    </div>
  );
}

type OnAdd = (m: MovieResult, status: "want" | "done", open?: boolean) => void;

function ResultList({ movies, added, onAdd }: { movies: MovieResult[]; added: Record<string, Added>; onAdd: OnAdd }) {
  return (
    <ul className="flex flex-col gap-3">
      {movies.map((m) => (
        <ResultRow key={m.external_id} movie={m} added={added[m.external_id]} onAdd={onAdd} />
      ))}
    </ul>
  );
}

/** "Em alta": some quando não há nada (TMDB fora ou sem chave). */
function Trending({
  trending,
  added,
  onAdd,
}: {
  trending: MovieResult[] | Promise<MovieResult[]>;
  added: Record<string, Added>;
  onAdd: OnAdd;
}) {
  const movies = Array.isArray(trending) ? trending : use(trending);
  if (movies.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title-2">Em alta</h2>
      <ResultList movies={movies} added={added} onAdd={onAdd} />
    </section>
  );
}

function ResultRow({
  movie: m,
  added,
  onAdd,
}: {
  movie: MovieResult;
  added: Added | undefined;
  onAdd: OnAdd;
}) {
  const info = [m.metadata.year, m.metadata.genres.join(", ")].filter(Boolean).join(" · ");
  const body = (
    <>
      <MoviePoster src={m.image_url} className="w-16" sizes="64px" width={64} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-body-strong">{m.title}</span>
        {info && <span className="truncate text-small text-muted-foreground">{info}</span>}
      </span>
    </>
  );
  const bodyClass = "flex min-w-0 flex-1 gap-3 text-left";

  return (
    <li className="flex flex-col gap-3 rounded-card bg-card p-3 shadow-soft">
      {added?.id ? (
        <Link href={`/filmes/${added.id}`} className={bodyClass}>
          {body}
        </Link>
      ) : added ? (
        <div className={bodyClass}>{body}</div>
      ) : (
        <button type="button" aria-label={`Abrir ${m.title}`} onClick={() => onAdd(m, "want", true)} className={bodyClass}>
          {body}
        </button>
      )}
      {added ? (
        <p className="flex items-center gap-1.5 self-end text-small font-semibold text-primary-strong">
          <Check className="size-4" aria-hidden="true" />
          {ADDED_LABEL[added.status]}
        </p>
      ) : (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" aria-label={`Já vimos ${m.title}`} onClick={() => onAdd(m, "done")}>
            Já vimos
          </Button>
          <Button size="sm" aria-label={`Quero ver ${m.title}`} onClick={() => onAdd(m, "want")}>
            Quero ver
          </Button>
        </div>
      )}
    </li>
  );
}
