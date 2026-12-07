"use client";

import { useActionState } from "react";
import { addExperience } from "@/actions/experiences";
import type { ItemFormState } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ExperienceForm() {
  const [state, action, pending] = useActionState<ItemFormState, FormData>(addExperience, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <Label htmlFor="title">Nome</Label>
      <Input id="title" name="title" maxLength={120} placeholder="Ex.: nadar com golfinhos" />
      <Label htmlFor="place">Local (opcional)</Label>
      <Input id="place" name="place" maxLength={120} />
      <Label htmlFor="link">Link (opcional)</Label>
      <Input id="link" name="link" type="url" inputMode="url" maxLength={500} placeholder="https://" />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" name="status" value="want" disabled={pending}>
          Quero fazer
        </Button>
        <Button type="submit" name="status" value="done" variant="outline" disabled={pending}>
          Já fizemos
        </Button>
      </div>
    </form>
  );
}
