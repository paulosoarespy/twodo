"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { linkItem } from "@/actions/trips";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Option = { id: string; title: string };

export function AddToTrip({
  tripId,
  kind,
  options,
}: {
  tripId: string;
  kind: "restaurant" | "experience";
  options: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const restaurant = kind === "restaurant";
  const label = restaurant ? "Adicionar restaurante" : "Adicionar experiência";

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>Escolha um item da lista para ligar a esta viagem.</DialogDescription>
          </DialogHeader>
          {options.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {restaurant ? "Nenhum restaurante livre na lista." : "Nenhuma experiência livre na lista."}
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto overscroll-contain">
              {options.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    disabled={pending}
                    className="w-full rounded-md px-3 py-2 text-left hover:bg-muted"
                    onClick={() =>
                      start(async () => {
                        const r = await linkItem(tripId, o.id);
                        setError(r.error ?? null);
                        if (!r.error) setOpen(false);
                      })
                    }
                  >
                    {o.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Link
            href={restaurant ? "/restaurantes/novo" : "/experiencias/nova"}
            className={buttonVariants({ variant: "ghost" })}
          >
            {restaurant ? "Novo restaurante" : "Nova experiência"}
          </Link>
        </DialogContent>
      </Dialog>
    </>
  );
}
