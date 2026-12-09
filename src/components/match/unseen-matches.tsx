"use client";

import { useRef, useState } from "react";
import { markMatchesSeen } from "@/actions/match";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { kindPath, type ItemKind } from "@/lib/kind-path";
import { MatchCelebration } from "./match-celebration";

type Person = { shape: AvatarShape; color: string | null };
export type UnseenMatch = { id: string; title: string; image_url: string | null; kind: ItemKind };

/** Ids já fechados nesta aba: a tela pode voltar com os mesmos itens antes de o servidor saber. */
const closed = new Set<string>();

/**
 * "Deu match!" para quem não estava no celular quando o outro deu o último like.
 * Vários de uma vez: uma tela só, com "e mais N matches". Fechar ou abrir um item marca todos como vistos.
 */
export function UnseenMatches({ items, me, partner }: { items: UnseenMatch[]; me: Person; partner: Person }) {
  const fresh = items.filter((i) => !closed.has(i.id));
  const [open, setOpen] = useState(true);
  const marked = useRef(false);
  if (!open || fresh.length === 0) return null;

  const [first, ...rest] = fresh;
  function close() {
    if (marked.current) return;
    marked.current = true;
    const ids = fresh.map((i) => i.id);
    for (const id of ids) closed.add(id);
    setOpen(false);
    void markMatchesSeen(ids).catch(() => {
      // Sem rede: a comemoração volta na próxima abertura, sem derrubar a tela.
    });
  }

  return (
    <MatchCelebration
      me={me}
      partner={partner}
      title={first.title}
      imageUrl={first.image_url}
      href={`${kindPath(first.kind)}/${first.id}`}
      kind={first.kind}
      onContinue={close}
      onLeave={close}
      continueLabel="Continuar"
      more={rest.map((m) => ({ id: m.id, title: m.title, href: `${kindPath(m.kind)}/${m.id}` }))}
    />
  );
}

/** Só para testes. */
export function resetUnseenForTests() {
  closed.clear();
}
