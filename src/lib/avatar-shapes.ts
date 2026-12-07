// TwoDo — formas dos personagens (avatares). viewBox 0 0 500 500. Cópia de docs/brand/avatar-shapes.ts.
// Uso: <svg viewBox="0 0 500 500"><path d={SHAPES[shape]} fill={cor} /><path d={EYES} fill="#fff" /></svg>
// Triângulo usa stroke para cantos arredondados: renderize com stroke={cor} strokeWidth={70} strokeLinejoin="round".

export type AvatarShape = "hexagono" | "flor" | "circulo" | "quadrado" | "triangulo" | "gota";

/** Ordem de exibição no onboarding/perfil. */
export const SHAPES_LIST: AvatarShape[] = ["hexagono", "flor", "circulo", "quadrado", "triangulo", "gota"];

export const SHAPE_LABELS: Record<AvatarShape, string> = {
  hexagono: "Hexágono",
  flor: "Flor",
  circulo: "Círculo",
  quadrado: "Quadrado",
  triangulo: "Triângulo",
  gota: "Gota",
};

/** Forma vinda do banco (text); valor desconhecido cai no hexágono. */
export const toShape = (value: string | null | undefined): AvatarShape =>
  SHAPES_LIST.includes(value as AvatarShape) ? (value as AvatarShape) : "hexagono";

export const SHAPES: Record<AvatarShape, string> = {
  hexagono:
    "M247.763 0.051C249.254 -0.017 250.746 -0.017 252.237 0.051C262.434 0.518 271.993 5.209 291.109 14.59L446.109 90.651C470.888 102.811 483.278 108.891 490.758 119.652C491.842 121.212 492.84 122.834 493.747 124.509C500 136.059 500 150.109 500 178.209V321.791C500 349.891 500 363.94 493.747 375.491C492.84 377.166 491.842 378.788 490.758 380.348C483.278 391.109 470.888 397.189 446.109 409.349L291.109 485.41C271.993 494.791 262.434 499.482 252.237 499.949C250.746 500.017 249.254 500.017 247.763 499.949C237.566 499.482 228.007 494.791 208.891 485.41L53.89 409.349C29.112 397.189 16.722 391.109 9.242 380.348C8.158 378.788 7.16 377.166 6.253 375.491C0 363.94 0 349.891 0 321.791V178.209C0 150.109 0 136.059 6.253 124.509C7.16 122.834 8.158 121.212 9.242 119.652C16.722 108.891 29.112 102.811 53.89 90.651L208.891 14.59C228.007 5.209 237.566 0.518 247.763 0.051Z",
  flor:
    "M170.537 58.159C181.21 24.44 212.751 0 250 0C287.249 0 318.79 24.44 329.463 58.158C360.853 41.862 400.438 46.883 426.776 73.223C453.115 99.562 458.137 139.146 441.841 170.537C475.56 181.209 500 212.75 500 250C500 287.25 475.56 318.791 441.841 329.463C458.137 360.853 453.115 400.437 426.775 426.776C400.437 453.115 360.853 458.137 329.464 441.841C318.791 475.561 287.25 500 250 500C212.751 500 181.209 475.56 170.537 441.84C139.147 458.137 99.562 453.116 73.223 426.776C46.884 400.437 41.862 360.853 58.158 329.463C24.44 318.79 0 287.249 0 250C0 212.75 24.44 181.209 58.158 170.537C41.861 139.147 46.883 99.562 73.223 73.223C99.562 46.883 139.147 41.862 170.537 58.159Z",
  circulo: "M250 18A232 232 0 1 1 249.99 18Z",
  quadrado: "M162 22H338A140 140 0 0 1 478 162V338A140 140 0 0 1 338 478H162A140 140 0 0 1 22 338V162A140 140 0 0 1 162 22Z",
  triangulo: "M250 50L460 430H40Z",
  gota: "M250 18C335 140 455 225 455 330C455 425 365 482 250 482C135 482 45 425 45 330C45 225 165 140 250 18Z",
};

/** Os dois olhinhos — iguais em todas as formas. */
export const EYES =
  "M280 280.67C280 263.731 293.431 250 310 250C326.569 250 340 263.731 340 280.67V352.233C340 369.172 326.569 382.904 310 382.904C293.431 382.904 280 369.172 280 352.233V280.67Z M160 280.67C160 263.731 173.431 250 190 250C206.569 250 220 263.731 220 280.67V352.233C220 369.172 206.569 382.904 190 382.904C173.431 382.904 160 369.172 160 352.233V280.67Z";

/** Símbolo da dupla: avatar A em (0,4), avatar B em (381,0), viewBox 0 0 882 504. B fica por cima. */
export const PAIR_LAYOUT = { viewBox: "0 0 882 504", a: { x: 0, y: 4 }, b: { x: 381, y: 0 } };
