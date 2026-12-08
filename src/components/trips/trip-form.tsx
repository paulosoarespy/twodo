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

/** Campo v2: rótulo acima, fundo afundado, 52 de altura, borda na cor do usuário no foco. */
const CAMPO = "h-[52px] rounded-campo border-transparent bg-sunken px-4 text-base md:text-base focus-visible:border-primary focus-visible:ring-0";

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
      <Label className="text-meta text-muted-foreground" htmlFor="destination">Destino</Label>
      <Input className={CAMPO} {...field("destination")} maxLength={120} defaultValue={trip?.destination} />
      <FieldError inputId="destination" message={errors.destination} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label className="text-meta text-muted-foreground" htmlFor="start_date">Ida</Label>
          <Input className={CAMPO} {...field("start_date")} type="date" defaultValue={trip?.start_date ?? ""} />
          <FieldError inputId="start_date" message={errors.start_date} />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-meta text-muted-foreground" htmlFor="end_date">Volta</Label>
          <Input className={CAMPO} {...field("end_date")} type="date" defaultValue={trip?.end_date ?? ""} />
          <FieldError inputId="end_date" message={errors.end_date} />
        </div>
      </div>
      <Label className="text-meta text-muted-foreground" htmlFor="lodging_cost">Hospedagem (R$)</Label>
      <Input className={CAMPO} {...field("lodging_cost")} inputMode="decimal" placeholder="Ex.: 1.200,00" defaultValue={money(trip?.lodging_cost_cents)} />
      <FieldError inputId="lodging_cost" message={errors.lodging_cost} />
      <Label className="text-meta text-muted-foreground" htmlFor="savings_goal">Meta para guardar (R$)</Label>
      <Input className={CAMPO} {...field("savings_goal")} inputMode="decimal" placeholder="Ex.: 5.000,00" defaultValue={money(trip?.savings_goal_cents)} />
      <FieldError inputId="savings_goal" message={errors.savings_goal} />
      <Label className="text-meta text-muted-foreground" htmlFor="notes">Notas</Label>
      <Textarea className="rounded-campo border-transparent bg-sunken px-4 py-3 text-base md:text-base focus-visible:border-primary focus-visible:ring-0" {...field("notes")} maxLength={1000} defaultValue={trip?.notes ?? ""} />
      <FieldError inputId="notes" message={errors.notes} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Salvando..." : "Salvar viagem"}
      </Button>
    </form>
  );
}
