"use client";

import type { ItemKind } from "@/lib/revalidate";
import { useActionState, useEffect, useState } from "react";
import { saveRating, type RatingFormState } from "@/actions/ratings";
import { Button } from "@/components/ui/button";
import {
  CONSISTENCY_MIN_VISITS,
  CRITERIA_LABELS,
  FILM_KEYS,
  FILM_LABELS,
  FILM_MISSING,
  FILM_OPTIONAL,
  filmScore,
  formatScore,
  NOT_APPLICABLE,
  type Criteria,
  type FilmCriteria,
  type MovieCriteria,
} from "@/lib/ratings";
import { cn } from "@/lib/utils";

type Key = keyof typeof CRITERIA_LABELS | keyof typeof FILM_LABELS | "nota";
type Value = number | typeof NOT_APPLICABLE;
type Values = Partial<Record<Key, Value>>;
const LABELS: Record<Key, string> = { ...CRITERIA_LABELS, ...FILM_LABELS, nota: "Nota" };
const REQUIRED: Key[] = ["ambiente", "comida", "atendimento"];
const MISSING = "Dê nota para ambiente, comida e atendimento";

/** Avaliação por critérios já salva: o opcional que falta foi marcado como "não se aplica". */
function initialValues(initial: Props["initial"]): Values {
  const values: Values = { ...initial };
  if (initial && "fotografia" in initial) for (const k of FILM_OPTIONAL) values[k] ??= NOT_APPLICABLE;
  return values;
}

/** Só as notas dadas, sem os "não se aplica". */
function filmNumbers(values: Values): Partial<FilmCriteria> {
  return Object.fromEntries(FILM_KEYS.flatMap((k) => (typeof values[k] === "number" ? [[k, values[k]]] : [])));
}

type Props = {
  itemId: string;
  visitCount: number;
  initial?: Partial<Criteria> | Partial<MovieCriteria>;
  onDone?: (state: { revealed: boolean }) => void;
  kind: ItemKind;
};

function ScoreRow({
  name,
  value,
  disabled,
  optional,
  onChange,
}: {
  name: Key;
  value?: Value;
  disabled?: boolean;
  optional?: boolean;
  onChange: (v: Value) => void;
}) {
  const label = LABELS[name];
  return (
    <fieldset disabled={disabled} className="flex flex-wrap items-center justify-between gap-2">
      <legend className="sr-only">{label}</legend>
      <span className={cn("text-sm", disabled && "text-muted-foreground")}>{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              aria-label={`${label} ${n}`}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-full border text-sm",
                "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-40",
                typeof value === "number" && n <= value && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {n}
            </span>
          </label>
        ))}
      </div>
      {optional && (
        <label className="ml-auto cursor-pointer">
          <input
            type="radio"
            name={name}
            value={NOT_APPLICABLE}
            aria-label={`${label}: não se aplica`}
            checked={value === NOT_APPLICABLE}
            onChange={() => onChange(NOT_APPLICABLE)}
            className="peer sr-only"
          />
          <span
            className={cn(
              "flex h-8 items-center rounded-full border px-3 text-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
              value === NOT_APPLICABLE && "border-primary bg-primary text-primary-foreground",
            )}
          >
            Não se aplica
          </span>
        </label>
      )}
    </fieldset>
  );
}

export function RatingForm({ itemId, visitCount, initial, onDone, kind }: Props) {
  const film = kind === "movie";
  // Experiência usa a nota única {nota}.
  const single = kind === "experience";
  const [state, action, pending] = useActionState<RatingFormState, FormData>(
    saveRating.bind(null, itemId),
    {},
  );
  const [values, setValues] = useState<Values>(() => initialValues(initial));
  const [clientError, setClientError] = useState<string | null>(null);
  const locked = visitCount < CONSISTENCY_MIN_VISITS;

  useEffect(() => {
    if (state.ok) onDone?.({ revealed: Boolean(state.revealed) });
  }, [state, onDone]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const required = film ? FILM_KEYS : single ? (["nota"] as const) : REQUIRED;
    const missing = required.some((k) => values[k] == null);
    setClientError(missing ? (film ? FILM_MISSING : single ? "Dê uma nota de 1 a 5" : MISSING) : null);
    if (missing) e.preventDefault();
  }

  const set = (k: Key) => (v: Value) => setValues((prev) => ({ ...prev, [k]: v }));
  const average = film ? filmScore(filmNumbers(values)) : null;
  const error = clientError ?? state.error;

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-3 rounded-xl bg-card p-4">
      {film ? (
        <>
          {FILM_KEYS.map((k) => (
            <ScoreRow key={k} name={k} value={values[k]} optional={FILM_OPTIONAL.includes(k)} onChange={set(k)} />
          ))}
          <p className="flex items-baseline justify-between border-t pt-3">
            <span className="text-body-strong">Sua nota (média)</span>
            <output className="text-lg font-semibold">{average == null ? "–" : formatScore(average)}</output>
          </p>
          {values.nota != null && (
            <p className="text-meta text-muted-foreground">
              Sua nota antiga é {values.nota}. Ao salvar, passa a valer a média dos critérios.
            </p>
          )}
        </>
      ) : single ? (
        <ScoreRow name="nota" value={values.nota} onChange={set("nota")} />
      ) : (
        <>
          {REQUIRED.map((k) => (
            <ScoreRow key={k} name={k} value={values[k]} onChange={set(k)} />
          ))}
          <ScoreRow
            name="consistencia"
            value={locked ? undefined : values.consistencia}
            disabled={locked}
            onChange={set("consistencia")}
          />
        </>
      )}
      {!film && !single && locked && (
        <p className="text-xs text-muted-foreground">
          Libera depois de 3 visitas (faltam {CONSISTENCY_MIN_VISITS - visitCount})
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Salvar avaliação
      </Button>
    </form>
  );
}
