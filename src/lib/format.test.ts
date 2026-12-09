import { describe, expect, it } from "vitest";
import { addDaysISO, formatLongDate } from "./format";

describe("addDaysISO", () => {
  it("vira o mês e o ano", () => {
    expect(addDaysISO("2026-12-01", -1)).toBe("2026-11-30");
    expect(addDaysISO("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("formatLongDate", () => {
  it("dia da semana com maiúscula, sem ano no ano corrente", () => {
    expect(formatLongDate("2026-12-05", "2026-12-09")).toBe("Sábado, 5 de dezembro");
  });
  it("com ano quando é de outro ano", () => {
    expect(formatLongDate("2025-12-06", "2026-12-09")).toBe("Sábado, 6 de dezembro de 2025");
  });
});
