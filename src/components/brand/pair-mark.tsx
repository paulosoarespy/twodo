import type { CSSProperties } from "react";
import { PAIR_LAYOUT, type AvatarShape, type Expression } from "@/lib/avatar-shapes";
import { Avatar, ShapePaths } from "./avatar";

type Character = { shape: AvatarShape; color: string };

type Props = {
  a?: Character;
  /** Segundo membro; ausente = flor em neutro/200 (parceiro ainda não entrou). */
  b?: Character;
  /** Largura em px. Abaixo de 32 px mostra só um personagem. */
  size?: number;
  /** Expressão dos dois personagens. */
  expression?: Expression;
  className?: string;
  /** Cada personagem chega do seu lado (só nos momentos a dois). */
  entrance?: boolean;
};

const EMPTY_A: Character = { shape: "hexagono", color: "var(--primary)" };
const EMPTY_B: Character = { shape: "flor", color: "var(--neutro-200)" };
const [, , vw, vh] = PAIR_LAYOUT.viewBox.split(" ").map(Number);

/** Símbolo da dupla: os dois personagens, B por cima. */
export function PairMark({ a = EMPTY_A, b = EMPTY_B, size = 64, expression, className, entrance = false }: Props) {
  if (size < 32) return <Avatar shape={a.shape} color={a.color} size={size} expression={expression} className={className} />;

  return (
    <svg
      viewBox={PAIR_LAYOUT.viewBox}
      width={size}
      height={(size * vh) / vw}
      // Sem isto o SVG corta os personagens enquanto eles ainda estão fora do lugar.
      overflow={entrance ? "visible" : undefined}
      className={className}
      aria-hidden="true"
    >
      {[
        { c: a, pos: PAIR_LAYOUT.a },
        { c: b, pos: PAIR_LAYOUT.b },
      ].map(({ c, pos }, i) => (
        <g
          key={i}
          className={entrance ? "momento-personagem" : undefined}
          // 24 px na tela, convertidos para a unidade do viewBox: A vem da esquerda, B da direita.
          style={entrance ? ({ "--vem-de": `${((i === 0 ? -24 : 24) * vw) / size}px` } as CSSProperties) : undefined}
        >
          <svg x={pos.x} y={pos.y} width={500} height={500} viewBox="0 0 500 500">
            <ShapePaths shape={c.shape} color={c.color} expression={expression} />
          </svg>
        </g>
      ))}
    </svg>
  );
}
