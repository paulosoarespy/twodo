"use client";

import Link from "next/link";
import { Link2, Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { createSpace, joinSpace, type SpaceFormState } from "@/actions/space";
import { Button } from "@/components/ui/button";
import { normalizeInviteCode } from "@/lib/invite-code";

function ErrorText({ state }: { state: SpaceFormState }) {
  return state.error ? (
    <p role="alert" className="text-body text-destructive">
      {state.error}
    </p>
  ) : null;
}

const optionCard = "flex w-full items-center gap-4 rounded-card bg-card p-4 text-left shadow-soft transition-opacity duration-100 active:opacity-80";

/** Opção "Criar nosso espaço": envia o formulário direto; depois vem a tela de convidar. */
export function CreateSpaceForm() {
  const [state, action, pending] = useActionState<SpaceFormState, FormData>(createSpace, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <button type="submit" disabled={pending} className={optionCard}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Plus className="size-5" aria-hidden="true" />
        </span>
        <span className="flex flex-col">
          <span className="text-body-strong">Criar nosso espaço</span>
          <span className="text-small text-muted-foreground">Você chama seu par logo depois</span>
        </span>
      </button>
      <ErrorText state={state} />
    </form>
  );
}

/** Opção "Tenho um código": abre o passo do código na mesma página. */
export function HaveCodeOption() {
  return (
    <Link href="/espaco?codigo=1" className={optionCard}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
        <Link2 className="size-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col">
        <span className="text-body-strong">Tenho um código</span>
        <span className="text-small text-muted-foreground">Seu par já criou e te mandou</span>
      </span>
    </Link>
  );
}

/** Passo do código: aceita espaço, minúsculas, ponto ou hífen e envia já normalizado. */
export function JoinSpaceForm({ code = "" }: { code?: string }) {
  const [state, action, pending] = useActionState<SpaceFormState, FormData>(joinSpace, {});
  const [value, setValue] = useState(code);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label htmlFor="code" className="sr-only">
        Código do convite
      </label>
      <input
        id="code"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="one-time-code"
        autoCorrect="off"
        spellCheck={false}
        maxLength={12}
        aria-describedby="code-help"
        className="h-[72px] w-full rounded-full border-2 border-transparent bg-card text-center text-[30px] font-semibold tracking-[0.1em] uppercase shadow-soft outline-none focus:border-primary"
      />
      <input type="hidden" name="code" value={normalizeInviteCode(value)} />
      <p id="code-help" className="text-center text-body text-muted-foreground">
        São 6 letras e números. Maiúsculas não importam.
      </p>
      <ErrorText state={state} />
      <Button type="submit" disabled={pending}>
        Entrar no espaço
      </Button>
    </form>
  );
}

/** Botão único usado na página do convite: o código já vem no link. */
export function AcceptInviteButton({ code }: { code: string }) {
  const [state, action, pending] = useActionState<SpaceFormState, FormData>(joinSpace, {});
  return (
    <form action={action} className="flex w-full flex-col items-center gap-3">
      <input type="hidden" name="code" value={normalizeInviteCode(code)} />
      <ErrorText state={state} />
      <Button type="submit" className="w-full" disabled={pending}>
        Aceitar convite
      </Button>
    </form>
  );
}
