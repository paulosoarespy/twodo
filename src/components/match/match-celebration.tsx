"use client";

import Link from "next/link";
import { PairMark } from "@/components/brand/pair-mark";
import { CoupleBackdrop } from "@/components/kit/couple-backdrop";
import { buttonVariants } from "@/components/ui/button";
import type { AvatarShape } from "@/lib/avatar-shapes";
import type { ItemKind } from "@/lib/kind-path";

type Person = { shape: AvatarShape; color: string | null };

const COPY: Record<ItemKind, { verb: string; cta: string }> = {
  movie: { verb: "ver", cta: "Ver filme" },
  restaurant: { verb: "ir em", cta: "Ver restaurante" },
  experience: { verb: "fazer", cta: "Ver experiência" },
};

/** "Deu match!" em tela cheia, com as cores e formas dos dois. */
export function MatchCelebration({
  me,
  partner,
  title,
  imageUrl,
  href,
  kind,
  onContinue,
  onLeave,
  continueLabel = "Continuar no match",
  more = [],
}: {
  me: Person;
  partner: Person;
  title: string;
  imageUrl: string | null;
  href: string;
  kind: ItemKind;
  onContinue: () => void;
  /** Chamado ao tocar no link do item (sai da tela). */
  onLeave?: () => void;
  continueLabel?: string;
  /** Outros matches mostrados de uma vez: "e mais N matches". */
  more?: { id: string; title: string; href: string }[];
}) {
  const copy = COPY[kind];
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="deu-match" className="momento-fundo fixed inset-0 z-50 overflow-y-auto">
      <CoupleBackdrop a={me.color} b={partner.color} confetti>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+48px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
          <PairMark
            size={200}
            expression="feliz"
            entrance
            a={{ shape: me.shape, color: me.color ?? "var(--primary)" }}
            b={{ shape: partner.shape, color: partner.color ?? "var(--primary)" }}
          />
          <div className="momento-texto flex flex-col gap-2">
            <h2 id="deu-match" className="text-display">
              Deu match!
            </h2>
            <p className="text-body text-muted-foreground">
              Vocês dois querem {copy.verb} {title}.
            </p>
          </div>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="momento-texto h-[210px] w-[140px] rounded-card object-cover shadow-lifted" />
          )}
          {more.length > 0 && (
            <section className="flex w-full flex-col gap-2 text-left">
              <h3 className="text-body-strong">
                e mais {more.length} {more.length === 1 ? "match" : "matches"}
              </h3>
              <ul className="overflow-hidden rounded-card bg-card shadow-soft [&>li+li]:border-t [&>li+li]:border-line">
                {more.map((m) => (
                  <li key={m.id}>
                    <Link href={m.href} onClick={onLeave} className="flex min-h-[52px] items-center px-4 text-body">
                      {m.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="mt-auto flex w-full flex-col items-center gap-3">
            <Link href={href} onClick={onLeave} className={buttonVariants({ className: "w-full" })}>
              {copy.cta}
            </Link>
            <button type="button" onClick={onContinue} className="h-11 text-body-strong text-primary-strong">
              {continueLabel}
            </button>
          </div>
        </div>
      </CoupleBackdrop>
    </div>
  );
}
