"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { linkItem } from "@/actions/trips";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type TripOption = { id: string; title: string; linked: boolean };
type Tab = "restaurant" | "experience";

/** Folha "Adicionar à viagem": abas, seleção múltipla e o que já está na viagem esmaecido. */
export function AddToTrip({
  tripId,
  destination,
  restaurants,
  experiences,
}: {
  tripId: string;
  destination: string;
  restaurants: TripOption[];
  experiences: TripOption[];
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("restaurant");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const options = tab === "restaurant" ? restaurants : experiences;

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function submit() {
    start(async () => {
      for (const id of selected) {
        const r = await linkItem(tripId, id);
        if (r.error) {
          setError(r.error);
          return;
        }
      }
      setError(null);
      setSelected(new Set());
      setOpen(false);
    });
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Adicionar à viagem</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-hero">
          <DialogHeader>
            <DialogTitle className="text-title-2">Adicionar à viagem</DialogTitle>
            <DialogDescription>Escolham o que querem fazer em {destination}.</DialogDescription>
          </DialogHeader>
          <div role="tablist" aria-label="Tipo" className="flex rounded-full bg-sunken p-1">
            {(["restaurant", "experience"] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn("h-9 flex-1 rounded-full text-meta", tab === t ? "bg-card shadow-soft" : "text-muted-foreground")}
              >
                {t === "restaurant" ? "Restaurantes" : "Experiências"}
              </button>
            ))}
          </div>
          {options.length === 0 ? (
            <p className="text-body text-muted-foreground">
              {tab === "restaurant" ? "Nenhum restaurante na lista." : "Nenhuma experiência na lista."}
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col overflow-y-auto overscroll-contain">
              {options.map((o) => {
                const on = selected.has(o.id);
                return (
                  <li key={o.id}>
                    <label className={cn("flex min-h-[52px] items-center gap-3 border-b border-line py-2", o.linked && "opacity-50")}>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-body truncate">{o.title}</span>
                        {o.linked && <span className="text-meta text-muted-foreground">já está na viagem</span>}
                      </span>
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        aria-label={o.title}
                        checked={o.linked || on}
                        disabled={o.linked || pending}
                        onChange={() => toggle(o.id)}
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-[26px] items-center justify-center rounded-full border-2 border-line peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                          on && "border-primary bg-primary text-white",
                          o.linked && "border-transparent text-muted-foreground",
                        )}
                      >
                        {(on || o.linked) && <Check className="size-4" />}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          {error && (
            <p role="alert" className="text-small text-destructive">
              {error}
            </p>
          )}
          <Button disabled={selected.size === 0 || pending} onClick={submit} className="w-full">
            {pending ? "Adicionando..." : selected.size ? `Adicionar ${selected.size}` : "Adicionar"}
          </Button>
          <Link
            href={tab === "restaurant" ? "/restaurantes/novo" : "/experiencias/nova"}
            className={buttonVariants({ variant: "ghost" })}
          >
            {tab === "restaurant" ? "Novo restaurante" : "Nova experiência"}
          </Link>
        </DialogContent>
      </Dialog>
    </>
  );
}
