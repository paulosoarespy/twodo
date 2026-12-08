import type { CSSProperties, ReactNode } from "react";
import { coupleStyle } from "@/lib/theme";

/** Amarelo do brilho, fixo (não é cor de usuário). */
const SPARK = "#F5B400";

/** 34 peças em posições fixas (x e y em %, tamanho em px, giro em graus). Sem aleatório no render. */
const PIECES = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 37 + 11) % 96,
  y: (i * 53 + 7) % 70,
  w: 4 + ((i * 5) % 7),
  h: 4 + ((i * 3) % 7),
  r: (i * 41) % 90,
  delay: (i % 6) * 40,
  color: i % 6 === 0 ? SPARK : i % 2 === 0 ? "var(--a-500)" : "var(--b-500)",
}));

type Props = { a: string | null | undefined; b: string | null | undefined; confetti?: boolean; children: ReactNode };

/** Fundo de momento a dois: a cor 100 de A vem de cima e a de B de baixo, sobre o fundo da página. */
export function CoupleBackdrop({ a, b, confetti, children }: Props) {
  const style = {
    ...coupleStyle(a, b),
    background:
      "linear-gradient(to bottom, var(--a-100) 0%, transparent 78%), linear-gradient(to top, var(--b-100) 0%, transparent 78%), var(--bg-page)",
  } as CSSProperties;
  return (
    <div className="relative min-h-dvh overflow-hidden" style={style}>
      {confetti && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {PIECES.map((p, i) => (
            <span
              key={i}
              data-confetti
              className="confete absolute rounded-[2px]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.w,
                height: p.h,
                background: p.color,
                rotate: `${p.r}deg`,
                animationDelay: `${p.delay}ms`,
              }}
            />
          ))}
        </div>
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
