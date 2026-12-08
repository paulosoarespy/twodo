"use client";

import Link from "next/link";
import { Dices } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pickRandom } from "@/lib/decide";
import { kindPath, type ItemKind } from "@/lib/kind-path";

type DecideItem = { id: string; title: string; image_url: string | null; subtitle?: string | null };

const TITLE: Record<ItemKind, string> = {
  movie: "Filme para hoje",
  restaurant: "Restaurante para hoje",
  experience: "Experiência sorteada",
};

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Sem `children`, é o botão pequeno "Decide por nós"; com `children`, o gatilho é um card. */
export function DecideButton({
  items,
  kind,
  children,
  className,
}: {
  items: DecideItem[];
  kind: ItemKind;
  children?: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<DecideItem | null>(null);
  const [shuffling, setShuffling] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }

  useEffect(() => stop, []);

  if (items.length === 0) return null;

  function draw(previous: string | null) {
    const result = pickRandom(items, previous);
    if (!result) return;
    if (timer.current) clearInterval(timer.current);
    if (items.length < 2 || reducedMotion()) {
      setShuffling(null);
      setPicked(result);
      return;
    }
    // Troca rápida de títulos (~600 ms) antes de mostrar o sorteado.
    let ticks = 0;
    setPicked(null);
    timer.current = setInterval(() => {
      ticks++;
      if (ticks >= 4) {
        if (timer.current) clearInterval(timer.current);
        timer.current = null;
        setShuffling(null);
        setPicked(result);
      } else {
        setShuffling(items[Math.floor(Math.random() * items.length)].title);
      }
    }, 150);
  }

  return (
    <>
      {children ? (
        <button
          type="button"
          className={className}
          onClick={() => {
            setOpen(true);
            draw(null);
          }}
        >
          {children}
        </button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setOpen(true);
            draw(null);
          }}
        >
          <Dices className="size-4" aria-hidden="true" />
          Decide por nós
        </Button>
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            stop();
            setShuffling(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{TITLE[kind]}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-2 text-center" aria-live="polite">
            {picked ? (
              <>
                {picked.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={picked.image_url} alt="" className="max-h-56 rounded-lg object-cover" />
                )}
                <h3 className="text-title-1">{picked.title}</h3>
                {picked.subtitle && <p className="text-sm text-muted-foreground">{picked.subtitle}</p>}
              </>
            ) : (
              <p className="text-title-1 text-muted-foreground">{shuffling ?? "…"}</p>
            )}
          </div>
          <div className="flex justify-center gap-2">
            {items.length > 1 && (
              <Button variant="outline" disabled={!picked} onClick={() => draw(picked?.id ?? null)}>
                Sortear outro
              </Button>
            )}
            {picked && (
              <Link href={`${kindPath(kind)}/${picked.id}`} className={buttonVariants()}>
                Ver
              </Link>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
