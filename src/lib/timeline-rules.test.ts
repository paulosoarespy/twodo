import { describe, expect, it } from "vitest";
import {
  afterCursor,
  decodeCursor,
  encodeCursor,
  groupByMonth,
  mergeTimeline,
  type TimelineEvent,
} from "./timeline-rules";

const member = { id: "u1", display_name: "user_a", shape: "hexagono" as const, color: null };

function entry(id: string, date: string, created_at: string): TimelineEvent {
  return {
    type: "entry",
    id,
    date,
    created_at,
    kind: "movie",
    item: { id: `i-${id}`, title: id, image_url: null },
    author: member,
    note: null,
    dish: null,
    negative: false,
    photo_url: null,
  };
}

function trip(id: string, date: string): TimelineEvent {
  return { type: "trip", id, date, created_at: `${date}T00:00:00Z`, destination: id, end_date: null };
}

describe("mergeTimeline", () => {
  it("ordena por data e, no mesmo dia, pelo registro mais recente", () => {
    const a = entry("a", "2026-12-01", "2026-12-01T10:00:00Z");
    const b = entry("b", "2026-12-05", "2026-12-05T10:00:00Z");
    const c = entry("c", "2026-12-01", "2026-12-01T20:00:00Z");
    const { events, next } = mergeTimeline([a, b, c], [], 30);
    expect(events.map((e) => e.id)).toEqual(["b", "c", "a"]);
    expect(next).toBeNull();
  });

  it("pagina sem repetir nem pular registros do mesmo dia", () => {
    const all = Array.from({ length: 35 }, (_, i) =>
      entry(`e${String(i).padStart(2, "0")}`, `2026-12-0${(i % 3) + 1}`, "2026-12-01T10:00:00Z"),
    );
    const first = mergeTimeline(all, [], 30);
    expect(first.events).toHaveLength(30);
    expect(first.next).toEqual({
      date: first.events[29].date,
      created_at: first.events[29].created_at,
      id: first.events[29].id,
    });
    const rest = all.filter((e) => afterCursor(e, first.next!));
    const second = mergeTimeline(rest, [], 30);
    expect(second.events).toHaveLength(5);
    expect(second.next).toBeNull();
    const ids = [...first.events, ...second.events].map((e) => e.id);
    expect(new Set(ids).size).toBe(35);
  });

  it("põe a viagem pela data de ida", () => {
    const { events } = mergeTimeline(
      [entry("depois", "2026-12-02", "2026-12-02T10:00:00Z"), entry("antes", "2026-11-30", "2026-11-30T10:00:00Z")],
      [trip("viagem", "2026-12-01")],
      30,
    );
    expect(events.map((e) => e.id)).toEqual(["depois", "viagem", "antes"]);
  });
});

describe("cursor", () => {
  it("ida e volta", () => {
    const c = { date: "2026-12-01", created_at: "2026-12-01T10:00:00Z", id: "6f1c2a34-5b6d-4e7f-8a9b-0c1d2e3f4a5b" };
    expect(decodeCursor(encodeCursor(c))).toEqual(c);
  });
  it("valor inválido vira null", () => {
    expect(decodeCursor("lixo")).toBeNull();
    expect(decodeCursor(undefined)).toBeNull();
  });
});

describe("groupByMonth", () => {
  it("agrupa com rótulo em português", () => {
    const groups = groupByMonth([
      entry("a", "2026-12-05", "2026-12-05T10:00:00Z"),
      entry("b", "2026-12-01", "2026-12-01T10:00:00Z"),
      entry("c", "2026-11-20", "2026-11-20T10:00:00Z"),
    ]);
    expect(groups.map((g) => g.label)).toEqual(["Dezembro de 2026", "Novembro de 2026"]);
    expect(groups[0].events).toHaveLength(2);
  });

  it("só a primeira letra do mês fica maiúscula", () => {
    const [g] = groupByMonth([entry("a", "2027-03-05", "2027-03-05T10:00:00Z")]);
    expect(g.label).toBe("Março de 2027");
  });
});

describe("ordem igual à do banco", () => {
  it("empate de data e created_at desempata pelo id em ordem de bytes (decrescente)", () => {
    const t = "2026-12-01T10:00:00Z";
    const ids = ["0a-1", "0a1", "A1", "b1", "a1"];
    const { events } = mergeTimeline(ids.map((id) => entry(id, "2026-12-01", t)), [], 30);
    const bytes = [...ids].sort((x, y) => (x < y ? 1 : x > y ? -1 : 0));
    expect(events.map((e) => e.id)).toEqual(bytes);
  });
});
