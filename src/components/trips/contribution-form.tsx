"use client";

import { useActionState, useEffect, useRef } from "react";
import { addContribution, type ContributionFormState } from "@/actions/savings";
import { Button } from "@/components/ui/button";
import { FieldError, fieldErrorProps } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ContributionForm({ tripId, today }: { tripId: string; today: string }) {
  const [state, action, pending] = useActionState<ContributionFormState, FormData>(
    addContribution.bind(null, tripId),
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors ?? {};
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="amount">Valor (R$)</Label>
          <Input id="amount" name="amount" inputMode="decimal" placeholder="Ex.: 200,00" required {...fieldErrorProps("amount", errors.amount)} />
          <FieldError inputId="amount" message={errors.amount} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="contribution-date">Data</Label>
          <Input id="contribution-date" name="date" type="date" max={today} defaultValue={today} required {...fieldErrorProps("contribution-date", errors.date)} />
          <FieldError inputId="contribution-date" message={errors.date} />
        </div>
      </div>
      <Label htmlFor="contribution-note">Nota (opcional)</Label>
      <Input id="contribution-note" name="note" maxLength={200} {...fieldErrorProps("contribution-note", errors.note)} />
      <FieldError inputId="contribution-note" message={errors.note} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : "Guardar dinheiro"}
      </Button>
    </form>
  );
}
