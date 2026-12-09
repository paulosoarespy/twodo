import { describe, expect, it } from "vitest";
import { registrantNote, type EntryRow } from "./entries";

const row = (notes: EntryRow["entry_notes"]): EntryRow => ({
  id: "e1",
  date: "2026-12-05",
  created_at: "2026-12-05T10:00:00Z",
  author_id: "a",
  negative: false,
  entry_notes: notes,
  entry_photos: [],
});
const note = (author: string, text: string, at: string) => ({ id: `n-${author}`, author_id: author, note: text, dish: null, created_at: at });

describe("registrantNote (linha do tempo)", () => {
  it("é o comentário de quem registrou, mesmo que o outro tenha comentado antes", () => {
    expect(registrantNote(row([note("b", "Do B", "2026-12-05T10:01:00Z"), note("a", "Do A", "2026-12-05T10:02:00Z")]))?.note).toBe("Do A");
  });
  it("quem registrou não comentou: nada (o texto do outro não vai com o nome de quem registrou)", () => {
    expect(registrantNote(row([note("b", "Do B", "2026-12-05T10:01:00Z")]))).toBeNull();
  });
});
