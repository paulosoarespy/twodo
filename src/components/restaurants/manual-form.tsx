"use client";

import { useActionState } from "react";
import { addManualRestaurant, type ItemFormState } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ManualForm() {
  const [state, action, pending] = useActionState<ItemFormState, FormData>(addManualRestaurant, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <Label htmlFor="title">Nome</Label>
      <Input id="title" name="title" required maxLength={120} />
      <Label htmlFor="address">Endereço (opcional)</Label>
      <Input id="address" name="address" maxLength={200} />
      <Label htmlFor="category">Categoria (opcional)</Label>
      <Input id="category" name="category" maxLength={60} placeholder="Ex.: japonês" />
      <Label htmlFor="google_rating">Nota do Google (opcional)</Label>
      <Input id="google_rating" name="google_rating" inputMode="decimal" maxLength={3} placeholder="Ex.: 4,5" />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" name="status" value="want" disabled={pending}>
          Quero ir
        </Button>
        <Button type="submit" name="status" value="done" variant="outline" disabled={pending}>
          Já fomos
        </Button>
      </div>
    </form>
  );
}
