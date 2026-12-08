import { describe, expect, it } from "vitest";
import { formatBRL, parseBRL, sortTrips, TRIP_PHASE_LABEL, tripDays, tripPhase, tripSchema } from "./trip-rules";

const today = "2026-12-07";

describe("tripPhase", () => {
  it("estado pelas datas", () => {
    expect(tripPhase(null, null, today)).toBe("undated");
    expect(tripPhase("2026-12-20", "2026-12-27", today)).toBe("planned");
    expect(tripPhase("2026-12-05", "2026-12-07", today)).toBe("ongoing");
    expect(tripPhase("2026-12-07", null, today)).toBe("ongoing");
    expect(tripPhase("2026-12-01", "2026-12-06", today)).toBe("past");
    expect(tripPhase("2026-12-06", null, today)).toBe("past");
    expect(TRIP_PHASE_LABEL.past).toBe("Já fomos");
  });
});

describe("BRL", () => {
  it("parse", () => {
    expect(parseBRL("1.234,56")).toBe(123456);
    expect(parseBRL("1234,5")).toBe(123450);
    expect(parseBRL("1234")).toBe(123400);
    expect(parseBRL("R$ 80")).toBe(8000);
    expect(parseBRL("")).toBeNull();
    expect(parseBRL("-10")).toBe("invalid");
    expect(parseBRL("abc")).toBe("invalid");
  });
  it("format", () => {
    expect(formatBRL(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
  });
});

describe("tripDays", () => {
  it("conta os dois extremos", () => {
    expect(tripDays("2026-12-20", "2026-12-27")).toBe(8);
    expect(tripDays("2026-12-20", null)).toBe(1);
    expect(tripDays(null, null)).toBeNull();
  });
});

describe("tripSchema", () => {
  const msg = (v: Record<string, string>) => tripSchema.safeParse(v).error?.issues[0].message;
  it("mensagens", () => {
    expect(msg({ destination: " " })).toBe("Para onde vocês vão?");
    expect(msg({ destination: "x", start_date: "2026-12-20", end_date: "2026-12-19" })).toBe("A volta é antes da ida.");
    expect(msg({ destination: "x", end_date: "2026-12-19" })).toBe("Informe a ida.");
    expect(msg({ destination: "x", lodging_cost: "abc" })).toBe("Valor inválido.");
    expect(tripSchema.safeParse({ destination: "x", notes: "a".repeat(1001) }).success).toBe(false);
  });
  it("válido completo", () => {
    expect(
      tripSchema.parse({
        destination: " Noronha ",
        start_date: "2026-12-20",
        end_date: "2026-12-27",
        lodging_cost: "1.234,56",
        notes: "levar protetor",
      }),
    ).toEqual({
      destination: "Noronha",
      start_date: "2026-12-20",
      end_date: "2026-12-27",
      lodging_cost_cents: 123456,
      savings_goal_cents: null,
      notes: "levar protetor",
    });
    expect(tripSchema.parse({ destination: "x", start_date: "", end_date: "", lodging_cost: "", notes: "" })).toEqual({
      destination: "x",
      start_date: null,
      end_date: null,
      lodging_cost_cents: null,
      savings_goal_cents: null,
      notes: null,
    });
  });
});

describe("sortTrips", () => {
  it("acontecendo, planejadas (mais próxima), sem data e já fomos (mais recentes)", () => {
    const t = (id: string, phase: "undated" | "planned" | "ongoing" | "past", start: string | null, created = "2026-01-01") => ({
      id,
      phase,
      start_date: start,
      end_date: start,
      created_at: created,
    });
    const sorted = sortTrips([
      t("past-old", "past", "2026-01-01"),
      t("planned-far", "planned", "2027-05-01"),
      t("undated-old", "undated", null, "2026-01-01"),
      t("ongoing", "ongoing", "2026-12-07"),
      t("planned-near", "planned", "2026-12-20"),
      t("past-new", "past", "2026-11-01"),
      t("undated-new", "undated", null, "2026-06-01"),
    ]);
    expect(sorted.map((x) => x.id)).toEqual([
      "ongoing",
      "planned-near",
      "planned-far",
      "undated-new",
      "undated-old",
      "past-new",
      "past-old",
    ]);
  });
});

import { daysUntil, tripDayOf } from "./trip-rules";

describe("contagem de dias", () => {
  it("daysUntil conta os dias até a ida", () => {
    expect(daysUntil("2026-12-20", "2026-12-08")).toBe(12);
  });
  it("tripDayOf diz o dia da viagem", () => {
    expect(tripDayOf("2026-12-20", "2026-12-22")).toBe(3);
  });
});
