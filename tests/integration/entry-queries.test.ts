import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ENTRY_COLUMNS, ITEM_PHOTOS_FILTER, ITEM_PHOTOS_SELECT } from "../../src/lib/entry-columns";
import { cleanup, createTestUser, type TestUser } from "./helpers";

// As consultas que as telas usam (comentários e fotos embutidos na visita), contra o banco de verdade.
let userA: TestUser;
let userB: TestUser;
let spaceId: string;
let itemId: string;
let entryId: string;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  const { data: space } = await userA.client.rpc("create_space", {});
  spaceId = space!.id;
  await userB.client.rpc("join_space", { p_code: space!.invite_code });
  itemId = (
    await userA.client
      .from("items")
      .insert({ space_id: spaceId, kind: "restaurant", source: "manual", title: "Cantina" })
      .select("id")
      .single()
  ).data!.id;
  entryId = (await userA.client.from("entries").insert({ item_id: itemId, space_id: spaceId }).select("id").single()).data!.id;
  await userA.client.rpc("save_entry_note", { p_entry_id: entryId, p_note: "Ótimo", p_dish: "Risoto" });
  await userB.client.rpc("save_entry_note", { p_entry_id: entryId, p_note: "Voltaria", p_dish: "" });
  await userB.client.from("entry_photos").insert({ entry_id: entryId, space_id: spaceId, path: `${spaceId}/${itemId}/${entryId}/b.webp` });
});
afterAll(cleanup);

describe("consultas da visita", () => {
  it("lista do item: visita com os dois comentários e a foto", async () => {
    const { data, error } = await userB.client.from("entries").select(ENTRY_COLUMNS).eq("item_id", itemId);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    const row = data![0];
    expect(row.entry_notes.map((n) => n.note).sort()).toEqual(["Voltaria", "Ótimo"]);
    expect(row.entry_photos.map((p) => p.author_id)).toEqual([userB.id]);
  });

  it("tela da visita e linha do tempo: com o item embutido", async () => {
    const { data, error } = await userA.client
      .from("entries")
      .select(`${ENTRY_COLUMNS}, item:items(id, title, kind, image_url)`)
      .eq("id", entryId)
      .maybeSingle();
    expect(error).toBeNull();
    expect(data!.item).toMatchObject({ id: itemId, title: "Cantina", kind: "restaurant" });
    expect(data!.entry_notes).toHaveLength(2);
  });

  it("fotos das visitas de um item (para apagar com o item)", async () => {
    const { data, error } = await userA.client.from("entry_photos").select(ITEM_PHOTOS_SELECT).eq(ITEM_PHOTOS_FILTER, itemId);
    expect(error).toBeNull();
    expect(data!.map((p) => p.path)).toEqual([`${spaceId}/${itemId}/${entryId}/b.webp`]);
  });
});
