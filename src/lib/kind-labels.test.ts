import { describe, expect, it } from "vitest";
import { kindLabels } from "./kind-labels";
import { normalizeTitle } from "./recommendation";

describe("kindLabels", () => {
  it("apagar e confirmar por tipo", () => {
    expect(kindLabels("movie").deleteEntry).toBe("Apagar sessão");
    expect(kindLabels("movie").confirmDelete).toBe("Apagar esta sessão?");
    expect(kindLabels("restaurant").deleteEntry).toBe("Apagar visita");
    expect(kindLabels("experience").deleteEntry).toBe("Apagar registro");
  });
  it("experiência", () => {
    expect(kindLabels("experience").addEntry).toBe("Marcar como feito");
    expect(kindLabels("experience").empty).toBe("Ainda não fizeram");
    expect(kindLabels("experience").duplicate).toBe("Essa experiência já está na lista");
  });
  it("restaurante e filme mantêm os textos de hoje", () => {
    expect(kindLabels("restaurant").addEntry).toBe("Registrar visita");
    expect(kindLabels("restaurant").saveEntry).toBe("Salvar visita");
    expect(kindLabels("movie").addEntry).toBe("Marcar como assistido");
    expect(kindLabels("movie").empty).toBe("Ainda não assistiram");
  });
});

describe("normalizeTitle", () => {
  it("ignora caixa, espaços e acentos", () => {
    expect(normalizeTitle("  Interestelar ")).toBe(normalizeTitle("interestelar"));
    expect(normalizeTitle("Ação")).toBe("acao");
  });
});
