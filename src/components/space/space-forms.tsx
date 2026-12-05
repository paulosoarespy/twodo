"use client";

import { useActionState } from "react";
import { createSpace, joinSpace, type SpaceFormState } from "@/actions/space";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ErrorText({ state }: { state: SpaceFormState }) {
  return state.error ? (
    <p role="alert" className="text-sm text-destructive">
      {state.error}
    </p>
  ) : null;
}

export function CreateSpaceForm() {
  const [state, action, pending] = useActionState<SpaceFormState, FormData>(createSpace, {});
  return (
    <Card>
      <CardHeader>
        <CardTitle>Criar nosso espaço</CardTitle>
        <CardDescription>Depois você convida a outra pessoa com um link.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-3">
          <Label htmlFor="name">Nome do espaço (opcional)</Label>
          <Input id="name" name="name" placeholder="Nosso espaço" maxLength={60} />
          <ErrorText state={state} />
          <Button type="submit" disabled={pending}>
            Criar espaço
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function JoinSpaceForm({ code = "" }: { code?: string }) {
  const [state, action, pending] = useActionState<SpaceFormState, FormData>(joinSpace, {});
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tenho um código</CardTitle>
        <CardDescription>Use o código de 6 caracteres que recebeu.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-3">
          <Label htmlFor="code">Código do convite</Label>
          <Input
            id="code"
            name="code"
            defaultValue={code}
            maxLength={8}
            autoCapitalize="characters"
            autoComplete="off"
            className="uppercase tracking-widest"
          />
          <ErrorText state={state} />
          <Button type="submit" variant="outline" disabled={pending}>
            Entrar no espaço
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/** Botão único usado na página do convite: o código já vem no link. */
export function AcceptInviteButton({ code }: { code: string }) {
  const [state, action, pending] = useActionState<SpaceFormState, FormData>(joinSpace, {});
  return (
    <form action={action} className="flex flex-col items-center gap-3">
      <input type="hidden" name="code" value={code} />
      <ErrorText state={state} />
      <Button type="submit" size="lg" disabled={pending}>
        Entrar no espaço
      </Button>
    </form>
  );
}
