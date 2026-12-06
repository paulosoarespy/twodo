"use client";

import { useActionState, useState } from "react";
import { setGoogleRating, type ItemFormState } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatRating } from "@/lib/format";

type Props = { itemId: string; rating: number | null };

/** Nota do Google exibida na página do restaurante, editável à mão. */
export function GoogleRatingField({ itemId, rating }: Props) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<ItemFormState, FormData>(
    async (prev, formData) => {
      const result = await setGoogleRating(itemId, prev, formData);
      if (!result.error) setEditing(false);
      return result;
    },
    {},
  );

  if (!editing) {
    return (
      <span className="inline-flex items-center gap-1">
        {rating != null ? `Google ${formatRating(rating)}` : "Sem nota do Google"}
        <Button
          type="button"
          variant="link"
          size="xs"
          aria-label="Editar nota do Google"
          onClick={() => setEditing(true)}
        >
          Editar
        </Button>
      </span>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <Label htmlFor={`google-rating-${itemId}`}>Nota do Google</Label>
      <Input
        id={`google-rating-${itemId}`}
        name="google_rating"
        inputMode="decimal"
        maxLength={3}
        defaultValue={rating != null ? formatRating(rating) : ""}
        className="w-20"
      />
      <Button type="submit" size="sm" disabled={pending}>
        Salvar
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
        Cancelar
      </Button>
      {state.error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
