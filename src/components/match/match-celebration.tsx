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
}: {
  me: Person;
  partner: Person;
  title: string;
  imageUrl: string | null;
  href: string;
  kind: ItemKind;
  onContinue: () => void;
}) {
  const copy = COPY[kind];
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="deu-match" className="fixed inset-0 z-50 overflow-y-auto">
      <CoupleBackdrop a={me.color} b={partner.color} confetti>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+48px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
          <PairMark
            size={200}
            expression="feliz"
            a={{ shape: me.shape, color: me.color ?? "var(--primary)" }}
            b={{ shape: partner.shape, color: partner.color ?? "var(--primary)" }}
          />
          <div className="flex flex-col gap-2">
            <h2 id="deu-match" className="text-display">
              Deu match!
            </h2>
            <p className="text-body text-muted-foreground">
              Vocês dois querem {copy.verb} {title}.
            </p>
          </div>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="h-[210px] w-[140px] rounded-card object-cover shadow-lifted" />
          )}
          <div className="mt-auto flex w-full flex-col items-center gap-3">
            <Link href={href} className={buttonVariants({ className: "w-full" })}>
              {copy.cta}
            </Link>
            <button type="button" onClick={onContinue} className="h-11 text-body-strong text-primary-strong">
              Continuar no match
            </button>
          </div>
        </div>
      </CoupleBackdrop>
    </div>
  );
}
