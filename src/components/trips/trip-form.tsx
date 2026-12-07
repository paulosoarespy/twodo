"use client";

import { useActionState, useState } from "react";
import { createTrip, updateTrip, type TripFormState } from "@/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatBRL, tripSchema } from "@/lib/trip-rules";

type TripValues = {
  id: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  lodging_cost_cents: number | null;
  savings_goal_cents: number | null;
  notes: string | null;
};

export function TripForm({ trip }: { trip?: TripValues }) {
  const [state, action, pending] = useActionState<TripFormState, FormData>(
    trip ? updateTrip.bind(null, trip.id) : createTrip,
    {},
  );
  const [clientError, setClientError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = tripSchema.safeParse(data);
    const error = parsed.success ? null : parsed.error.issues[0].message;
    setClientError(error);
    if (error) e.preventDefault();
  }

  const error = clientError ?? state.error;
  const money = (cents: number | null | undefined) => (cents != null ? formatBRL(cents).replace(/^R\$\s*/, "") : "");
  const cost = money(trip?.lodging_cost_cents);
  const goal = money(trip?.savings_goal_cents);
  return (
    <form action={action} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <Label htmlFor="destination">Destino</Label>
      <Input id="destination" name="destination" maxLength={120} defaultValue={trip?.destination} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="start_date">Ida</Label>
          <Input id="start_date" name="start_date" type="date" defaultValue={trip?.start_date ?? ""} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="end_date">Volta</Label>
          <Input id="end_date" name="end_date" type="date" defaultValue={trip?.end_date ?? ""} />
        </div>
      </div>
      <Label htmlFor="lodging_cost">Hospedagem (R$)</Label>
      <Input id="lodging_cost" name="lodging_cost" inputMode="decimal" placeholder="Ex.: 1.200,00" defaultValue={cost} />
      <Label htmlFor="savings_goal">Meta de economia (R$)</Label>
      <Input id="savings_goal" name="savings_goal" inputMode="decimal" placeholder="Ex.: 5.000,00" defaultValue={goal} />
      <Label htmlFor="notes">Notas</Label>
      <Textarea id="notes" name="notes" maxLength={1000} defaultValue={trip?.notes ?? ""} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Salvar viagem"}
      </Button>
    </form>
  );
}
