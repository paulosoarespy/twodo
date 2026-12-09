import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceId: string;
let itemA: string;
let itemB: string;

const newItem = async (u: TestUser, title: string) => {
  const { data, error } = await u.client
    .from("items")
    .insert({ space_id: spaceId, kind: "restaurant", source: "manual", title })
    .select("id")
    .single();
  if (error) throw error;
  return data!.id;
};
const newEntry = async (u: TestUser, item: string) => {
  const { data, error } = await u.client.from("entries").insert({ item_id: item, space_id: spaceId }).select("id").single();
  if (error) throw error;
  return data!.id;
};
const comment = (u: TestUser, entry: string, note: string, dish = "") =>
  u.client.rpc("save_entry_note", { p_entry_id: entry, p_note: note, p_dish: dish });
const photo = (u: TestUser, entry: string, name: string) =>
  u.client.from("entry_photos").insert({ entry_id: entry, space_id: spaceId, path: `${spaceId}/${itemA}/${entry}/${name}` });

beforeEach(async () => {
  await cleanup();
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data: space } = await userA.client.rpc("create_space", {});
  spaceId = space!.id;
  await userB.client.rpc("join_space", { p_code: space!.invite_code });
  await userC.client.rpc("create_space", {});
  itemA = await newItem(userA, "Cantina A");
  itemB = await newItem(userB, "Bistrô B");
});
afterAll(cleanup);

describe("visita do casal", () => {
  it("user_b comenta na visita de user_a; comentar de novo edita, não duplica", async () => {
    const e = await newEntry(userA, itemA);
    expect((await comment(userB, e, "Bom", "Massa")).error).toBeNull();
    expect((await comment(userB, e, "Muito bom", "Massa")).error).toBeNull();
    const { data } = await admin.from("entry_notes").select("author_id, note, dish").eq("entry_id", e);
    expect(data).toEqual([{ author_id: userB.id, note: "Muito bom", dish: "Massa" }]);
  });

  it("comentário vazio apaga o próprio; texto longo demais é recusado", async () => {
    const e = await newEntry(userA, itemA);
    await comment(userB, e, "Bom");
    expect((await comment(userB, e, "x".repeat(1001))).error).not.toBeNull();
    expect((await comment(userB, e, "  ", "")).error).toBeNull();
    const { count } = await admin.from("entry_notes").select("*", { count: "exact", head: true }).eq("entry_id", e);
    expect(count).toBe(0);
  });

  it("quem não é do espaço não comenta pela função", async () => {
    const e = await newEntry(userA, itemA);
    const { error } = await comment(userC, e, "Intruso");
    expect(error?.message).toContain("entry_not_found");
  });

  it("ninguém edita nem apaga o comentário do outro", async () => {
    const e = await newEntry(userA, itemA);
    await comment(userB, e, "Meu");
    const { data: upd } = await userA.client.from("entry_notes").update({ note: "Trocado" }).eq("entry_id", e).select("id");
    expect(upd).toEqual([]);
    const { data: del } = await userA.client.from("entry_notes").delete().eq("entry_id", e).select("id");
    expect(del).toEqual([]);
    const { data } = await admin.from("entry_notes").select("note").eq("entry_id", e);
    expect(data).toEqual([{ note: "Meu" }]);
  });

  it("quem não é do espaço não lê nem comenta", async () => {
    const e = await newEntry(userA, itemA);
    await comment(userA, e, "Nosso");
    expect((await userC.client.from("entry_notes").select("id").eq("entry_id", e)).data).toEqual([]);
    const { error } = await userC.client.from("entry_notes").insert({ entry_id: e, space_id: spaceId, note: "Intruso" });
    expect(error).not.toBeNull();
    const { error: pe } = await userC.client
      .from("entry_photos")
      .insert({ entry_id: e, space_id: spaceId, path: `${spaceId}/x/${e}/intruso.webp` });
    expect(pe).not.toBeNull();
  });

  it("user_a não apaga a visita com comentário de user_b; depois que user_b tira, apaga", async () => {
    const e = await newEntry(userA, itemA);
    await comment(userB, e, "Eu fui");
    const { data: blocked } = await userA.client.from("entries").delete().eq("id", e).select("id");
    expect(blocked).toEqual([]);
    await userB.client.from("entry_notes").delete().eq("entry_id", e);
    const { data: ok } = await userA.client.from("entries").delete().eq("id", e).select("id");
    expect(ok).toEqual([{ id: e }]);
  });

  it("foto do outro também segura a visita; foto e comentário próprios não", async () => {
    const e = await newEntry(userA, itemA);
    await comment(userA, e, "Meu");
    await photo(userA, e, "a.webp");
    await photo(userB, e, "b.webp");
    expect((await userA.client.from("entries").delete().eq("id", e).select("id")).data).toEqual([]);
    await userB.client.from("entry_photos").delete().eq("entry_id", e);
    expect((await userA.client.from("entries").delete().eq("id", e).select("id")).data).toEqual([{ id: e }]);
  });

  it("11ª foto da mesma pessoa na mesma visita é recusada", async () => {
    const e = await newEntry(userA, itemA);
    for (let i = 0; i < 10; i++) expect((await photo(userA, e, `${i}.webp`)).error).toBeNull();
    const { error } = await photo(userA, e, "10.webp");
    expect(error?.message).toContain("too_many_photos");
    expect((await photo(userB, e, "b.webp")).error).toBeNull();
  });

  it("space_id vem da visita, não do que o cliente manda", async () => {
    const e = await newEntry(userA, itemA);
    await userB.client.from("entry_notes").insert({ entry_id: e, space_id: crypto.randomUUID(), note: "x" });
    const { data } = await admin.from("entry_notes").select("space_id").eq("entry_id", e);
    expect(data).toEqual([{ space_id: spaceId }]);
  });

  it("leave_space: user_b leva o comentário e as fotos dele, com caminho novo", async () => {
    // Visita de user_a no item de user_b, com comentário e foto de user_b; o comentário de user_a fica.
    const e = await newEntry(userA, itemB);
    await comment(userA, e, "Da user_a");
    await comment(userB, e, "Da user_b", "Pizza");
    const oldPath = `${spaceId}/${itemB}/${e}/foto-b.webp`;
    await userB.client.from("entry_photos").insert({ entry_id: e, space_id: spaceId, path: oldPath });
    await userA.client.from("entry_photos").insert({ entry_id: e, space_id: spaceId, path: `${spaceId}/${itemB}/${e}/foto-a.webp` });

    const { data, error } = await userB.client.rpc("leave_space", { p_user: userB.id });
    expect(error).toBeNull();
    const newSpace = data![0].new_space_id;

    const { data: entries } = await admin.from("entries").select("id, item_id, author_id").eq("space_id", newSpace);
    expect(entries).toHaveLength(1);
    expect(entries![0].author_id).toBe(userB.id);
    const { data: notes } = await admin.from("entry_notes").select("author_id, note, dish").eq("space_id", newSpace);
    expect(notes).toEqual([{ author_id: userB.id, note: "Da user_b", dish: "Pizza" }]);
    const { data: photos } = await admin.from("entry_photos").select("author_id, path").eq("space_id", newSpace);
    const newPath = `${newSpace}/${entries![0].item_id}/${entries![0].id}/foto-b.webp`;
    expect(photos).toEqual([{ author_id: userB.id, path: newPath }]);
    expect(data!.map((r) => [r.old_path, r.new_path])).toEqual([[oldPath, newPath]]);

    // O espaço original continua com tudo.
    const { count } = await admin.from("entry_notes").select("*", { count: "exact", head: true }).eq("entry_id", e);
    expect(count).toBe(2);
  });

  it("comentário de quem saiu não impede apagar a visita", async () => {
    const e = await newEntry(userA, itemA);
    await comment(userB, e, "Fui junto");
    await userB.client.rpc("leave_space", { p_user: userB.id });
    expect((await userA.client.from("entries").delete().eq("id", e).select("id")).data).toEqual([{ id: e }]);
  });
});
