"use client";

import { useActionState, useEffect, useState } from "react";
import { addEntry, type EntryFormState } from "@/actions/entries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { validatePhoto } from "@/lib/photos";
import { kindLabels } from "@/lib/kind-labels";
import type { ItemKind } from "@/lib/revalidate";

type Props = { itemId: string; today: string; onDone?: () => void; kind?: ItemKind };

export function EntryForm({ itemId, today, onDone, kind = "restaurant" }: Props) {
  const labels = kindLabels(kind);
  const restaurant = kind === "restaurant";
  const [state, action, pending] = useActionState<EntryFormState, FormData>(
    addEntry.bind(null, itemId),
    {},
  );
  const [clientError, setClientError] = useState<string | null>(null);

  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const data = new FormData(e.currentTarget);
    const date = String(data.get("date") ?? "");
    const photo = data.get("photo");
    const error =
      date > today
        ? "A data não pode ser no futuro"
        : validatePhoto(photo instanceof File ? photo : null);
    setClientError(error);
    if (error) e.preventDefault();
  }

  const error = clientError ?? state.error;
  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-3 rounded-xl bg-card p-4">
      <Label htmlFor="date">{labels.dateLabel}</Label>
      <Input id="date" name="date" type="date" defaultValue={today} required />
      {restaurant && (
        <>
          <Label htmlFor="dish">Prato</Label>
          <Input id="dish" name="dish" maxLength={120} />
        </>
      )}
      <Label htmlFor="note">Comentário</Label>
      <Textarea id="note" name="note" maxLength={1000} />
      {restaurant && (
        <div className="flex items-center gap-2">
          <input id="negative" name="negative" type="checkbox" className="size-4 accent-primary" />
          <Label htmlFor="negative">Foi uma experiência ruim</Label>
        </div>
      )}
      <Label htmlFor="photo">Foto</Label>
      <Input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/heic" />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : labels.saveEntry}
      </Button>
    </form>
  );
}
