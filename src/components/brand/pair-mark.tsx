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
};

const EMPTY_A: Character = { shape: "hexagono", color: "var(--primary)" };
const EMPTY_B: Character = { shape: "flor", color: "var(--neutro-200)" };
const [, , vw, vh] = PAIR_LAYOUT.viewBox.split(" ").map(Number);

/** Símbolo da dupla: os dois personagens, B por cima. */
export function PairMark({ a = EMPTY_A, b = EMPTY_B, size = 64, expression, className }: Props) {
  if (size < 32) return <Avatar shape={a.shape} color={a.color} size={size} expression={expression} className={className} />;

  return (
    <svg
      viewBox={PAIR_LAYOUT.viewBox}
      width={size}
      height={(size * vh) / vw}
      className={className}
      aria-hidden="true"
    >
      {[
        { c: a, pos: PAIR_LAYOUT.a },
        { c: b, pos: PAIR_LAYOUT.b },
      ].map(({ c, pos }, i) => (
        <svg key={i} x={pos.x} y={pos.y} width={500} height={500} viewBox="0 0 500 500">
          <ShapePaths shape={c.shape} color={c.color} expression={expression} />
        </svg>
      ))}
    </svg>
  );
}
