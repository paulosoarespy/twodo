import { describe, expect, it } from "vitest";
import { DEFAULT_COLOR, getThemeStyle, PALETTE, themeVars } from "./theme";

const LIGHT = "oklch(0.985 0 0)";
const DARK = "oklch(0.205 0 0)";

describe("themeVars", () => {
  it("usa texto claro sobre o azul padrão", () => {
    expect(themeVars("#2563EC")["--primary-foreground"]).toBe(LIGHT);
  });

  it("usa texto escuro sobre cores claras", () => {
    expect(themeVars("#FF97D2")["--primary-foreground"]).toBe(DARK);
    expect(themeVars("#CA8A04")["--primary-foreground"]).toBe(DARK);
  });

  it("converte preto e branco para oklch", () => {
    expect(themeVars("#000000")["--primary"]).toBe("oklch(0.000 0.000 0.000)");
    expect(themeVars("#FFFFFF")["--primary"].startsWith("oklch(1.000 0.000")).toBe(true);
  });

  it("cai na cor padrão quando o hex é inválido", () => {
    expect(themeVars("azul")).toEqual(themeVars("#2563EC"));
  });
});

describe("paleta", () => {
  it("tem as 8 cores e o padrão azul", () => {
    expect(PALETTE).toEqual([
      "#2563EC", "#FF97D2", "#16A34A", "#F97316",
      "#9333EA", "#DC2626", "#0D9488", "#CA8A04",
    ]);
    expect(DEFAULT_COLOR).toBe("#2563EC");
  });
});

describe("getThemeStyle", () => {
  it("usa a cor padrão sem profile", () => {
    expect(getThemeStyle(null)).toEqual(themeVars(DEFAULT_COLOR));
  });
});
