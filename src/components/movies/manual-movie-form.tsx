"use client";

import { useActionState } from "react";
import { addManualMovie } from "@/actions/movies";
import type { ItemFormState } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ManualMovieForm({ defaultTitle = "" }: { defaultTitle?: string }) {
  const [state, action, pending] = useActionState<ItemFormState, FormData>(addManualMovie, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <Label htmlFor="title">Título</Label>
      <Input id="title" name="title" required maxLength={120} defaultValue={defaultTitle} />
      <Label htmlFor="year">Ano (opcional)</Label>
      <Input id="year" name="year" inputMode="numeric" maxLength={4} placeholder="Ex.: 2019" />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" name="status" value="want" disabled={pending}>
          Quero assistir
        </Button>
        <Button type="submit" name="status" value="done" variant="outline" disabled={pending}>
          Já assisti
        </Button>
      </div>
    </form>
  );
}
