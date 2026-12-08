import { EXPRESSIONS, SHAPES, type AvatarShape, type Expression } from "@/lib/avatar-shapes";

type Props = {
  shape: AvatarShape;
  /** Cor da forma (hex do perfil ou `var(...)`). Os olhos são sempre brancos. */
  color: string;
  /** Tamanho em px. Padrão 28 (visitas e comentários). */
  size?: number;
  /** Nome para o leitor de tela; sem título, o avatar é decorativo. */
  title?: string;
  /** Olhos do personagem. Padrão "neutro". */
  expression?: Expression;
  className?: string;
};

/** Personagem do TwoDo: forma + cor + olhinhos. */
export function Avatar({ shape, color, size = 28, title, expression = "neutro", className }: Props) {
  const label = title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const };
  return (
    <svg viewBox="0 0 500 500" width={size} height={size} className={className} {...label}>
      <ShapePaths shape={shape} color={color} expression={expression} />
    </svg>
  );
}

/** Forma + olhos, sem o <svg> em volta (reusado pelo símbolo da dupla). */
export function ShapePaths({
  shape,
  color,
  expression = "neutro",
}: {
  shape: AvatarShape;
  color: string;
  expression?: Expression;
}) {
  return (
    <>
      {shape === "triangulo" ? (
        <path d={SHAPES.triangulo} fill={color} stroke={color} strokeWidth={70} strokeLinejoin="round" />
      ) : (
        <path d={SHAPES[shape]} fill={color} />
      )}
      <path d={EXPRESSIONS[expression]} fill="#fff" />
    </>
  );
}
