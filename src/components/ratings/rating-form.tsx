"use client";

import type { ItemKind } from "@/lib/revalidate";
import { useActionState, useEffect, useState } from "react";
import { saveRating, type RatingFormState } from "@/actions/ratings";
import { Button } from "@/components/ui/button";
import { CONSISTENCY_MIN_VISITS, CRITERIA_LABELS, type Criteria, type MovieCriteria } from "@/lib/ratings";
import { cn } from "@/lib/utils";

type Key = keyof typeof CRITERIA_LABELS | "nota";
const LABELS: Record<Key, string> = { ...CRITERIA_LABELS, nota: "Nota" };
const REQUIRED: Key[] = ["ambiente", "comida", "atendimento"];
const MISSING = "Dê nota para ambiente, comida e atendimento";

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
  onChange,
}: {
  name: Key;
  value?: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const label = LABELS[name];
  return (
    <fieldset disabled={disabled} className="flex items-center justify-between gap-2">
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
                value != null && n <= value && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {n}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RatingForm({ itemId, visitCount, initial, onDone, kind }: Props) {
  // Filme e experiência usam a nota única {nota}.
  const movie = kind === "movie" || kind === "experience";
  const [state, action, pending] = useActionState<RatingFormState, FormData>(
    saveRating.bind(null, itemId),
    {},
  );
  const [values, setValues] = useState<Partial<Record<Key, number>>>((initial ?? {}) as Partial<Record<Key, number>>);
  const [clientError, setClientError] = useState<string | null>(null);
  const locked = visitCount < CONSISTENCY_MIN_VISITS;

  useEffect(() => {
    if (state.ok) onDone?.({ revealed: Boolean(state.revealed) });
  }, [state, onDone]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const missing = movie ? values.nota == null : REQUIRED.some((k) => values[k] == null);
    setClientError(missing ? (movie ? "Dê uma nota de 1 a 5" : MISSING) : null);
    if (missing) e.preventDefault();
  }

  const set = (k: Key) => (v: number) => setValues((prev) => ({ ...prev, [k]: v }));
  const error = clientError ?? state.error;

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-3 rounded-xl bg-card p-4">
      {movie ? (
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
      {!movie && locked && (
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
