import { describe, expect, it } from "vitest";
import {
  authorColor,
  coupleStyle,
  colorScale,
  DEFAULT_COLOR,
  PALETTE,
  PROFILE_COLORS,
  userThemeStyle,
} from "./theme";

describe("colorScale", () => {
  it("gera a escala do azul igual aos tokens da marca", () => {
    const s = colorScale("#2563EB");
    expect(s[50]).toBe("#F2F6FE");
    expect(s[100]).toBe("#E5ECFD");
    expect(s[500]).toBe("#2563EB");
    expect(s[700]).toBe("#1A45A4");
    expect(s[900]).toBe("#0E2659");
  });

  it("gera o 700 do rosa igual aos tokens", () => {
    expect(colorScale("#FF2FD0")[700]).toBe("#B32192");
  });
});

describe("userThemeStyle", () => {
  it("usa o azul padrão para cor inválida ou nula", () => {
    expect(userThemeStyle("azul")["--user-500"]).toBe("#2563EB");
    expect(userThemeStyle(null)["--user-500"]).toBe(DEFAULT_COLOR);
  });

  it("injeta a escala do usuário e os semânticos", () => {
    const vars = userThemeStyle("#FF2FD0");
    expect(vars["--user-100"]).toBe("#FFE6F9");
    expect(vars["--user-700"]).toBe("#B32192");
    expect(vars["--primary"]).toBe("#FF2FD0");
    expect(vars["--user-200"]).toBe(colorScale("#FF2FD0")[200]);
    expect(vars["--user-900"]).toBe(colorScale("#FF2FD0")[900]);
    expect(Object.keys(userThemeStyle(null)).filter((k) => k.startsWith("--user-"))).toHaveLength(10);
  });
});

describe("paleta", () => {
  it("tem as 8 cores da marca começando pelo azul", () => {
    expect(PALETTE).toHaveLength(8);
    expect(PALETTE[0]).toBe("#2563EB");
    expect(PROFILE_COLORS.map((c) => c.name)).toEqual([
      "Azul", "Rosa", "Verde", "Laranja", "Roxo", "Amarelo", "Ciano", "Vermelho",
    ]);
  });

  it("authorColor devolve o 500 do autor e o primário quando não há cor", () => {
    expect(authorColor("#12B76A")).toBe("#12B76A");
    expect(authorColor(null)).toBe("var(--primary)");
  });
});

describe("coupleStyle", () => {
  it("usa a escala de cada lado", () => {
    const s = coupleStyle("#12B76A", "#FF7A1A");
    expect(s["--a-100"]).toBe(colorScale("#12B76A")[100]);
    expect(s["--b-500"]).toBe("#FF7A1A");
  });

  it("par com a mesma cor não quebra", () => {
    const s = coupleStyle("#2563EB", "#2563EB");
    expect(s["--a-100"]).toBe(s["--b-100"]);
  });
});
