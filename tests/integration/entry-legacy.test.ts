import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

// Colunas antigas de entries (note, dish, photo_path) até a migration de limpeza depois do merge da 14c.
// Apagar este arquivo junto com essa migration.

let userA: TestUser;
let spaceId: string;
let itemA: string;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  const { data: space } = await userA.client.rpc("create_space", {});
  spaceId = space!.id;
  const { data } = await userA.client
    .from("items")
    .insert({ space_id: spaceId, kind: "restaurant", source: "manual", title: "Cantina A" })
    .select("id")
    .single();
  itemA = data!.id;
});
afterAll(cleanup);

describe("ponte com as colunas antigas de entries", () => {
  it("nenhuma nota, prato ou foto antiga ficou para trás", async () => {
    const { count: notes } = await admin
      .from("entries")
      .select("id, entry_notes!left(id)", { count: "exact", head: true })
      .or("note.not.is.null,dish.not.is.null")
      .is("entry_notes", null);
    expect(notes).toBe(0);
    const { count: photos } = await admin
      .from("entries")
      .select("id, entry_photos!left(id)", { count: "exact", head: true })
      .not("photo_path", "is", null)
      .is("entry_photos", null);
    expect(photos).toBe(0);
  });

  it("visita gravada do jeito antigo (nota, prato e foto) vira comentário e foto do autor", async () => {
    const path = `${spaceId}/${itemA}/antiga.jpg`;
    const { data } = await userA.client
      .from("entries")
      .insert({ item_id: itemA, space_id: spaceId, note: "Ótimo", dish: "Risoto", photo_path: path })
      .select("id")
      .single();
    const { data: notes } = await admin.from("entry_notes").select("author_id, note, dish").eq("entry_id", data!.id);
    expect(notes).toEqual([{ author_id: userA.id, note: "Ótimo", dish: "Risoto" }]);
    const { data: photos } = await admin.from("entry_photos").select("author_id, path, space_id").eq("entry_id", data!.id);
    expect(photos).toEqual([{ author_id: userA.id, path, space_id: spaceId }]);
  });

});
