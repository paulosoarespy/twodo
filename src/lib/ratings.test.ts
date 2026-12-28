import { describe, expect, it } from "vitest";
import { formatScore, memberScore, ratingErrorMessage, spaceScore, wasRevealed } from "./ratings";

const c = { ambiente: 4, comida: 5, atendimento: 3 };

describe("notas", () => {
  it("memberScore é a média dos três critérios", () => {
    expect(memberScore(c, 1)).toBe(4);
  });
  it("consistência só conta com 3 ou mais visitas", () => {
    expect(memberScore({ ...c, consistencia: 1 }, 2)).toBe(4);
    expect(memberScore({ ...c, consistencia: 1 }, 3)).toBe(3.25);
  });
  it("spaceScore", () => {
    expect(spaceScore([], 3)).toBeNull();
    expect(
      spaceScore(
        [{ criteria: { ambiente: 4, comida: 4, atendimento: 4 } }, { criteria: { ambiente: 3, comida: 3, atendimento: 3 } }],
        1,
      ),
    ).toBe(3.5);
  });
  it("formatScore", () => {
    expect(formatScore(4.25)).toBe("4,3");
  });
});

describe("ratingErrorMessage", () => {
  it("traduz os erros do banco", () => {
    expect(ratingErrorMessage({ message: "item_not_done" })).toBe("Registre uma visita antes de avaliar");
    expect(ratingErrorMessage({ message: "consistency_locked" })).toBe(
      "Consistência libera depois de 3 visitas",
    );
    expect(ratingErrorMessage({ message: "x" })).toBe("Algo deu errado. Tente de novo.");
  });
});

describe("wasRevealed", () => {
  it("revela quando eu não tinha avaliado e o outro sim", () => {
    expect(wasRevealed({ mine: false, others: 1 })).toBe(true);
    expect(wasRevealed({ mine: true, others: 1 })).toBe(false);
    expect(wasRevealed({ mine: false, others: 0 })).toBe(false);
  });
});

import { movieSpaceScore } from "./ratings";

describe("movieSpaceScore", () => {
  it("média das notas", () => {
    expect(movieSpaceScore([{ criteria: { nota: 4 } }, { criteria: { nota: 5 } }])).toBe(4.5);
  });
  it("sem notas → null", () => {
    expect(movieSpaceScore([])).toBeNull();
  });
});

import { blindMovieScore } from "./ratings";

describe("blindMovieScore", () => {
  const r = (author_id: string, nota: number) => ({ author_id, criteria: { nota } });
  it("esconde enquanto alguém que avaliou não está visível", () => {
    expect(blindMovieScore([r("a", 4)], ["a", "b"])).toBeNull();
  });
  it("todos visíveis → média", () => {
    expect(blindMovieScore([r("a", 4), r("b", 5)], ["a", "b"])).toBe(4.5);
  });
});

import { filmBreakdown, scoreOf } from "./ratings";

describe("critérios de filme", () => {
  const film = { fotografia: 5, musica: 4, atores: 3 };
  it("a nota é a média do que foi avaliado", () => {
    expect(scoreOf(film, 1)).toBe(4);
    expect(scoreOf({ ...film, suspense: 2, plot_twist: 1 }, 1)).toBe(3);
  });
  it("nota antiga continua valendo e entra na média do casal", () => {
    expect(scoreOf({ nota: 5 }, 1)).toBe(5);
    expect(movieSpaceScore([{ criteria: { nota: 5 } }, { criteria: film }])).toBe(4.5);
  });
  it("detalha os critérios de filme e nada nos outros", () => {
    expect(filmBreakdown({ ...film, plot_twist: 2 })).toBe("Fotografia 5 · Música 4 · Atores 3 · Plot twist 2");
    expect(filmBreakdown({ nota: 5 })).toBeNull();
  });
});
