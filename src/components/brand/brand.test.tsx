import { EXPRESSIONS } from "@/lib/avatar-shapes";
import { render } from "@testing-library/react";
import { Avatar } from "./avatar";
import { PairMark } from "./pair-mark";
import { Wordmark } from "./wordmark";

describe("Avatar", () => {
  it("pinta a forma na cor e os olhos de branco", () => {
    const { container } = render(<Avatar shape="flor" color="#FF2FD0" title="user_b" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("user_b");
    expect(container.querySelector('path[fill="#FF2FD0"]')).not.toBeNull();
    expect(container.querySelector('path[fill="#fff"]')).not.toBeNull();
  });

  it("sem título fica escondido do leitor de tela", () => {
    const { container } = render(<Avatar shape="circulo" color="#2563EB" />);
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("triângulo usa contorno para arredondar os cantos", () => {
    const { container } = render(<Avatar shape="triangulo" color="#12B76A" />);
    const path = container.querySelector('path[stroke="#12B76A"]')!;
    expect(path.getAttribute("stroke-width")).toBe("70");
  });
});

describe("PairMark", () => {
  const a = { shape: "hexagono" as const, color: "#2563EB" };

  it("sem o segundo membro mostra uma flor neutra", () => {
    const { container } = render(<PairMark a={a} />);
    expect(container.querySelectorAll("svg svg")).toHaveLength(2);
    expect(container.querySelector('path[fill="var(--neutro-200)"]')).not.toBeNull();
  });

  it("com entrance, cada personagem vem do seu lado; sem, nada anima", () => {
    const { container, rerender } = render(<PairMark a={a} size={200} entrance />);
    const [left, right] = Array.from(container.querySelectorAll<SVGGElement>(".momento-personagem"));
    expect(parseFloat(left.style.getPropertyValue("--vem-de"))).toBeLessThan(0);
    expect(parseFloat(right.style.getPropertyValue("--vem-de"))).toBeGreaterThan(0);
    expect(container.querySelector("svg")).toHaveAttribute("overflow", "visible");
    rerender(<PairMark a={a} size={200} />);
    expect(container.querySelector(".momento-personagem")).toBeNull();
  });

  it("abaixo de 32 px mostra só um personagem", () => {
    const { container } = render(<PairMark a={a} b={{ shape: "flor", color: "#FF2FD0" }} size={24} />);
    expect(container.querySelector('path[fill="#FF2FD0"]')).toBeNull();
    expect(container.querySelector('path[fill="#2563EB"]')).not.toBeNull();
  });
});

describe("Wordmark", () => {
  it("usa a cor do texto", () => {
    const { container } = render(<Wordmark />);
    expect(container.querySelector('[fill="currentColor"]')).not.toBeNull();
  });
});

describe("expressões do personagem", () => {
  it("usa os olhos da expressão pedida", () => {
    const { container } = render(<Avatar shape="flor" color="#FF2FD0" expression="feliz" />);
    expect(container.querySelectorAll("path")[1].getAttribute("d")).toBe(EXPRESSIONS.feliz);
  });

  it("sem expressão, usa o neutro", () => {
    const { container } = render(<Avatar shape="flor" color="#FF2FD0" />);
    expect(container.querySelectorAll("path")[1].getAttribute("d")).toBe(EXPRESSIONS.neutro);
  });
});
