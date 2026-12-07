"use client";

import { useActionState, useState } from "react";
import { createTrip, updateTrip, type TripFormState } from "@/actions/trips";
import { Button } from "@/components/ui/button";
import { FieldError, fieldErrorProps } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fieldErrorsOf, formatBRL, tripSchema } from "@/lib/trip-rules";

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
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = tripSchema.safeParse(data);
    const errors = parsed.success ? null : fieldErrorsOf(parsed.error);
    setClientErrors(errors);
    if (errors) e.preventDefault();
  }

  const errors = clientErrors ?? state.fieldErrors ?? {};
  const field = (id: string) => ({ id, name: id, ...fieldErrorProps(id, errors[id]) });
  const money = (cents: number | null | undefined) => (cents != null ? formatBRL(cents).replace(/^R\$\s*/, "") : "");
  return (
    <form action={action} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <Label htmlFor="destination">Destino</Label>
      <Input {...field("destination")} maxLength={120} defaultValue={trip?.destination} />
      <FieldError inputId="destination" message={errors.destination} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="start_date">Ida</Label>
          <Input {...field("start_date")} type="date" defaultValue={trip?.start_date ?? ""} />
          <FieldError inputId="start_date" message={errors.start_date} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="end_date">Volta</Label>
          <Input {...field("end_date")} type="date" defaultValue={trip?.end_date ?? ""} />
          <FieldError inputId="end_date" message={errors.end_date} />
        </div>
      </div>
      <Label htmlFor="lodging_cost">Hospedagem (R$)</Label>
      <Input {...field("lodging_cost")} inputMode="decimal" placeholder="Ex.: 1.200,00" defaultValue={money(trip?.lodging_cost_cents)} />
      <FieldError inputId="lodging_cost" message={errors.lodging_cost} />
      <Label htmlFor="savings_goal">Meta de economia (R$)</Label>
      <Input {...field("savings_goal")} inputMode="decimal" placeholder="Ex.: 5.000,00" defaultValue={money(trip?.savings_goal_cents)} />
      <FieldError inputId="savings_goal" message={errors.savings_goal} />
      <Label htmlFor="notes">Notas</Label>
      <Textarea {...field("notes")} maxLength={1000} defaultValue={trip?.notes ?? ""} />
      <FieldError inputId="notes" message={errors.notes} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Salvar viagem"}
      </Button>
    </form>
  );
}
