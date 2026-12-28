"use client";

import { Heart, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type CSSProperties } from "react";
import { swipeItem } from "@/actions/match";
import { Button } from "@/components/ui/button";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { kindPath, type ItemKind } from "@/lib/kind-path";
import { cn } from "@/lib/utils";
import { DecisionStamp } from "./decision-stamp";
import { MatchCelebration } from "./match-celebration";
import { useSwipe, type Decision } from "./use-swipe";

export type DeckItem = { id: string; title: string; image_url: string | null; subtitle: string | null };
type Person = { shape: AvatarShape; color: string | null };

const EXIT_MS = 300;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribe(cb: () => void) {
  const mq = window.matchMedia?.(REDUCE);
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
}
const useReducedMotion = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia?.(REDUCE).matches ?? false, () => false);

/** Um card do baralho. `back` é o de trás: já mostra o próximo item, mas não recebe toque nem leitor de tela. */
function DeckCard({
  item,
  style,
  stamp = null,
  bind,
  back = false,
}: {
  item: DeckItem;
  style: CSSProperties;
  stamp?: Decision | null;
  bind?: ReturnType<typeof useSwipe>["bind"];
  back?: boolean;
}) {
  return (
    <article
      {...bind}
      aria-label={item.title}
      aria-hidden={back || undefined}
      className={cn(
        "absolute inset-0 flex touch-pan-y flex-col justify-end overflow-hidden rounded-hero bg-sunken select-none",
        back ? "pointer-events-none shadow-soft" : "shadow-lifted",
      )}
      style={style}
    >
      {item.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image_url} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      {stamp && (
        <DecisionStamp
          type={stamp}
          className={cn("absolute top-6", stamp === "like" ? "left-6 -rotate-12" : "right-6 rotate-12")}
        />
      )}
      <div className="relative flex flex-col gap-1 p-6 text-white">
        <h3 className="text-title-1">{item.title}</h3>
        {item.subtitle && <p className="text-body text-white/80">{item.subtitle}</p>}
      </div>
    </article>
  );
}

export function SwipeDeck({
  items,
  kind,
  me,
  partner,
  kindLabel,
}: {
  items: DeckItem[];
  kind: ItemKind;
  me: Person;
  partner: Person;
  kindLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<DeckItem | null>(null);
  const [exiting, setExiting] = useState<Decision | null>(null);
  const busy = useRef(false);
  const failed = useRef(false);
  const [, start] = useTransition();
  const reduce = useReducedMotion();
  const current = items[index] ?? null;
  const next = items[index + 1] ?? null;

  const swipe = useSwipe({ onDecide: (d) => choose(d), disabled: !current });
  const { reset } = swipe;

  // Grava na hora e troca de card depois da saída (300 ms). Uma decisão por card.
  const choose = useCallback(
    (choice: Decision) => {
      if (!current || busy.current) return;
      busy.current = true;
      failed.current = false;
      const at = index;
      const item = current;
      setError(null);
      setExiting(choice);
      start(async () => {
        const r = await swipeItem(item.id, choice);
        if (r.error) {
          failed.current = true;
          setIndex(at);
          setError(r.error);
        } else if (r.matched) {
          setMatch(item);
        }
      });
      setTimeout(() => {
        // Erro que chegou antes do fim da saída: o card volta em vez de avançar.
        if (!failed.current) setIndex((i) => (i === at ? at + 1 : i));
        setExiting(null);
        busy.current = false;
        reset();
      }, EXIT_MS);
    },
    [current, index, reset],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") choose("pass");
      if (e.key === "ArrowRight") choose("like");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose]);

  const dragging = swipe.phase === "dragging";
  const stamp = exiting ?? swipe.stamp;
  let transform = `translate3d(${swipe.dx}px, 0, 0) rotate(${reduce ? 0 : swipe.rotation}deg)`;
  if (exiting) {
    const sign = exiting === "like" ? 1 : -1;
    transform = reduce ? "none" : `translate3d(${sign * 120}%, 0, 0) rotate(${sign * 12}deg)`;
  }
  const style = {
    transform,
    opacity: exiting && reduce ? 0 : 1,
    transition: dragging ? "none" : reduce ? "opacity 200ms ease-out" : `transform ${EXIT_MS}ms ${EASE}`,
  };

  return (
    <div className="flex flex-col items-center gap-5">
      {kindLabel && current && (
        <p className="text-meta text-muted-foreground">
          {kindLabel} da fila · {index + 1} de {items.length}
        </p>
      )}
      {current ? (
        <>
          <div className="relative h-[520px] w-full max-w-[350px]">
            {/* O de trás vem antes no DOM e tem a mesma key quando vira o da frente: o React mantém o elemento. */}
            {next && (
              <DeckCard
                key={next.id}
                item={next}
                back
                style={{
                  transform: exiting || reduce ? "scale(1)" : "scale(0.95)",
                  transition: reduce ? "none" : `transform ${EXIT_MS}ms ${EASE}`,
                }}
              />
            )}
            <DeckCard key={current.id} item={current} stamp={stamp} style={style} bind={swipe.bind} />
          </div>
          <div className="flex items-center gap-6">
            <Button variant="glass" size="icon" aria-label="Passar" className="size-16 shadow-soft" onClick={() => choose("pass")}>
              <X className="size-7" aria-hidden="true" />
            </Button>
            <Button size="icon" aria-label="Quero" className="size-16 shadow-soft" onClick={() => choose("like")}>
              <Heart className="size-7 fill-current" aria-hidden="true" />
            </Button>
          </div>
        </>
      ) : (
        <p className="py-8 text-center text-body text-muted-foreground">
          Vocês já passaram por tudo. Novos itens aparecem aqui.
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-body text-destructive">
          {error}
        </p>
      )}
      {match && (
        <MatchCelebration
          me={me}
          partner={partner}
          title={match.title}
          imageUrl={match.image_url}
          href={`${kindPath(kind)}/${match.id}`}
          kind={kind}
          onContinue={() => setMatch(null)}
        />
      )}
    </div>
  );
}
