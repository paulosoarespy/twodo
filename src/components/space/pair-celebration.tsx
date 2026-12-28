"use client";

import { useState, useSyncExternalStore } from "react";
import { PairMark } from "@/components/brand/pair-mark";
import { CoupleBackdrop } from "@/components/kit/couple-backdrop";
import { Button } from "@/components/ui/button";
import type { AvatarShape } from "@/lib/avatar-shapes";

type Person = { shape: AvatarShape; color: string | null; display_name: string };

const keyFor = (spaceId: string) => `twodo:par-celebrado:${spaceId}`;
const noop = () => () => {};

/** "Agora é a dois": aparece uma vez por aparelho quando o par já entrou. */
export function PairCelebration({ spaceId, me, partner }: { spaceId: string; me: Person; partner: Person | null }) {
  // No servidor conta como "já visto", para não piscar a tela cheia.
  const seen = useSyncExternalStore(noop, () => localStorage.getItem(keyFor(spaceId)) !== null, () => true);
  const [closed, setClosed] = useState(false);
  if (!partner || seen || closed) return null;

  function start() {
    localStorage.setItem(keyFor(spaceId), new Date().toISOString());
    setClosed(true);
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="agora-a-dois" className="momento-fundo fixed inset-0 z-50 overflow-y-auto">
      <CoupleBackdrop a={me.color} b={partner.color} confetti>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+72px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
          <PairMark
            size={220}
            expression="feliz"
            entrance
            a={{ shape: me.shape, color: me.color ?? "var(--primary)" }}
            b={{ shape: partner.shape, color: partner.color ?? "var(--primary)" }}
          />
          <div className="momento-texto flex flex-col gap-6">
            <h2 id="agora-a-dois" className="text-display">
              Agora é a dois
            </h2>
            <p className="text-body text-muted-foreground">
              {partner.display_name} entrou. Tudo o que vocês salvarem aparece para os dois, cada um com sua cor.
            </p>
          </div>
          <Button className="mt-auto w-full" onClick={start}>
            Começar
          </Button>
        </div>
      </CoupleBackdrop>
    </div>
  );
}
