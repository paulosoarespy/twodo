import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { createClient } from "@/lib/supabase/server";
import { addEntry, addEntryPhotos, deleteEntry, deleteEntryPhoto, saveEntryNote } from "@/actions/entries";

const ITEM = "11111111-1111-4111-8111-111111111111";
const ENTRY = "22222222-2222-4222-8222-222222222222";
const PHOTO = "33333333-3333-4333-8333-333333333333";

let uploads: string[];
let failUpload: (path: string, file: File) => boolean;
let photoRows: Record<string, unknown>[];
let removed: string[];
let rpcCalls: { fn: string; args: unknown }[];
let rpcResult: { data: unknown; error: { message: string } | null };
let entryInsert: Record<string, unknown> | null;
let deletedEntries: { id: string }[];
let photoInsertError: { message: string } | null;

function chain(result: unknown, list: unknown = result) {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "eq", "order", "delete", "in"]) c[m] = () => c;
  c.maybeSingle = async () => result;
  c.single = async () => result;
  c.then = (r: (v: unknown) => unknown) => Promise.resolve(list).then(r);
  return c;
}

beforeEach(() => {
  uploads = [];
  failUpload = () => false;
  photoRows = [];
  removed = [];
  rpcCalls = [];
  rpcResult = { data: null, error: null };
  entryInsert = null;
  deletedEntries = [{ id: ENTRY }];
  photoInsertError = null;
  vi.mocked(createClient).mockResolvedValue({
    rpc: async (fn: string, args: unknown) => {
      rpcCalls.push({ fn, args });
      return rpcResult;
    },
    storage: {
      from: () => ({
        upload: async (path: string, file: File) => {
          if (failUpload(path, file)) return { error: { message: "falhou" } };
          uploads.push(path);
          return { error: null };
        },
        remove: async (paths: string[]) => {
          removed.push(...paths);
          return {};
        },
      }),
    },
    from: (table: string) => {
      if (table === "items") return chain({ data: { id: ITEM, space_id: "s", kind: "restaurant" } });
      if (table === "entries")
        return {
          ...chain(
            { data: { id: ENTRY, item_id: ITEM, space_id: "s", author_id: "me", item: { kind: "restaurant" } } },
            { data: deletedEntries, error: null },
          ),
          insert: (row: Record<string, unknown>) => {
            entryInsert = row;
            return { select: () => ({ single: async () => ({ data: { id: ENTRY }, error: null }) }) };
          },
        };
      if (table === "entry_photos")
        return {
          ...chain(
            { data: { path: "s/i/e/a.webp", entry_id: ENTRY } },
            { data: [{ path: "s/i/e/a.webp", entry_id: ENTRY }], error: null },
          ),
          insert: async (row: Record<string, unknown>) => {
            if (photoInsertError) return { error: photoInsertError };
            photoRows.push(row);
            return { error: null };
          },
        };
      return chain({ data: null });
    },
  } as never);
});

const photo = (name: string) => new File([new Uint8Array(10)], name, { type: "image/webp" });
const form = (...files: File[]) => {
  const fd = new FormData();
  for (const f of files) fd.append("photos", f);
  return fd;
};

describe("addEntry", () => {
  it("cria só a visita e devolve o id", async () => {
    expect(await addEntry(ITEM, "2026-12-01", true)).toEqual({ id: ENTRY });
    expect(entryInsert).toEqual({ item_id: ITEM, space_id: "s", date: "2026-12-01", negative: true });
  });

  it("data no futuro não vai ao banco", async () => {
    expect((await addEntry(ITEM, "2999-01-01", false)).error).toBe("A data não pode ser no futuro");
    expect(entryInsert).toBeNull();
  });
});

describe("saveEntryNote", () => {
  it("salva pela função do banco", async () => {
    expect(await saveEntryNote(ENTRY, { note: " Ótimo ", dish: "Risoto" })).toEqual({});
    expect(rpcCalls).toEqual([{ fn: "save_entry_note", args: { p_entry_id: ENTRY, p_note: "Ótimo", p_dish: "Risoto" } }]);
  });

  it("comentário com 1001 caracteres é recusado antes do banco", async () => {
    expect(await saveEntryNote(ENTRY, { note: "x".repeat(1001) })).toEqual({ error: "Use até 1000 caracteres no comentário." });
    expect(rpcCalls).toEqual([]);
  });

  it("visita de outro espaço vira mensagem", async () => {
    rpcResult = { data: null, error: { message: "entry_not_found" } };
    expect(await saveEntryNote(ENTRY, { note: "oi" })).toEqual({ error: "Essa visita não existe mais." });
  });
});

describe("addEntryPhotos", () => {
  it("uma foto falha no envio: as outras ficam salvas e a falha volta pelo nome", async () => {
    failUpload = (_path, file) => file.name === "b.jpg";
    const r = await addEntryPhotos(ENTRY, form(photo("a.jpg"), photo("b.jpg"), photo("c.jpg")));
    expect(r).toEqual({ saved: 2, failed: ["b.jpg"] });
    expect(uploads).toHaveLength(2);
    expect(photoRows.map((p) => p.path)).toEqual(uploads);
    for (const p of uploads) expect(p).toMatch(new RegExp(`^s/${ITEM}/${ENTRY}/[0-9a-f-]{36}\\.webp$`));
  });

  it("arquivo inválido entra em failed sem subir, com o motivo", async () => {
    const gif = new File([new Uint8Array(10)], "x.gif", { type: "image/gif" });
    expect(await addEntryPhotos(ENTRY, form(gif))).toEqual({ saved: 0, failed: ["x.gif"], reason: "foto acima de 5 MB ou formato não aceito" });
    expect(uploads).toEqual([]);
  });

  it("11ª foto: o banco recusa, o arquivo sai do Storage e o motivo volta", async () => {
    photoInsertError = { message: "too_many_photos" };
    expect(await addEntryPhotos(ENTRY, form(photo("k.jpg")))).toEqual({ saved: 0, failed: ["k.jpg"], reason: "limite de 10 fotos por pessoa" });
    expect(removed).toEqual(uploads);
  });

  it("id inválido não vai ao banco", async () => {
    expect(await addEntryPhotos("x", form(photo("a.jpg")))).toEqual({ saved: 0, failed: ["a.jpg"], error: "Essa visita não existe mais." });
  });
});

describe("deleteEntry", () => {
  it("apaga a visita e as fotos dela no Storage e volta para o item (sem renderizar a visita apagada)", async () => {
    await expect(deleteEntry(ENTRY)).rejects.toThrow(`REDIRECT:/restaurantes/${ITEM}`);
    expect(removed).toEqual(["s/i/e/a.webp"]);
  });

  it("recusada pelo banco por causa do par: mensagem própria e nenhuma foto apagada", async () => {
    deletedEntries = [];
    rpcResult = { data: true, error: null };
    expect(await deleteEntry(ENTRY)).toEqual({
      error: "Essa visita tem comentário ou foto da outra pessoa. Ela precisa apagar o que colocou antes.",
    });
    expect(removed).toEqual([]);
  });
});

describe("deleteEntryPhoto", () => {
  it("apaga a linha e o arquivo", async () => {
    expect(await deleteEntryPhoto(PHOTO)).toEqual({});
    expect(removed).toEqual(["s/i/e/a.webp"]);
  });
});
