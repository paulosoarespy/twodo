import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceId: string;
let itemId: string;
let entryB: string;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceId = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  await userC.client.rpc("create_space", {});
});

afterAll(async () => {
  const { data } = await admin.storage.from("photos").list(`${spaceId}/${itemId}`);
  if (data?.length) {
    await admin.storage.from("photos").remove(data.map((f) => `${spaceId}/${itemId}/${f.name}`));
  }
  await cleanup();
});

describe("items", () => {
  it("user_a cria restaurante manual com autor e status want", async () => {
    const { data, error } = await userA.client
      .from("items")
      .insert({ space_id: spaceId, kind: "restaurant", source: "manual", title: "Cantina" })
      .select()
      .single();
    expect(error).toBeNull();
    expect(data!.created_by).toBe(userA.id);
    expect(data!.status).toBe("want");
    itemId = data!.id;
  });

  it("não aceita created_by de outra pessoa", async () => {
    const { error } = await userA.client.from("items").insert({
      space_id: spaceId,
      kind: "restaurant",
      source: "manual",
      title: "Outro",
      created_by: userB.id,
    });
    expect(error).not.toBeNull();
  });

  it("mesmo lugar do Google não entra duas vezes no espaço", async () => {
    const row = {
      space_id: spaceId,
      kind: "restaurant" as const,
      source: "google" as const,
      external_id: "abc",
      title: "Pizzaria",
    };
    expect((await userA.client.from("items").insert(row)).error).toBeNull();
    const { error } = await userB.client.from("items").insert(row);
    expect(error?.code).toBe("23505");
  });

  it("aceita item com origem geoapify e não repete o mesmo lugar", async () => {
    const row = {
      space_id: spaceId,
      kind: "restaurant" as const,
      source: "geoapify" as const,
      external_id: "51geo",
      title: "Lanchonete",
    };
    expect((await userA.client.from("items").insert(row)).error).toBeNull();
    const { error } = await userB.client.from("items").insert(row);
    expect(error?.code).toBe("23505");
  });
});

describe("entries", () => {
  it("visita de user_b move o item para done e conta 1 visita", async () => {
    const { data, error } = await userB.client
      .from("entries")
      .insert({ item_id: itemId, space_id: spaceId, dish: "Lasanha" })
      .select()
      .single();
    expect(error).toBeNull();
    expect(data!.author_id).toBe(userB.id);
    expect(data!.space_id).toBe(spaceId);
    entryB = data!.id;

    const { data: item } = await userA.client.from("items").select("status").eq("id", itemId).single();
    expect(item!.status).toBe("done");
    const { data: stats } = await userA.client
      .from("item_stats")
      .select("visit_count")
      .eq("item_id", itemId)
      .single();
    expect(stats!.visit_count).toBe(1);
  });

  it("user_c (outro espaço) não vê o item nem cria visita nele", async () => {
    const { data } = await userC.client.from("items").select("id").eq("id", itemId);
    expect(data).toEqual([]);
    const { error } = await userC.client.from("entries").insert({ item_id: itemId, space_id: spaceId });
    expect(error).not.toBeNull();
  });

  it("autor não move a visita para item de outro espaço", async () => {
    const { data: other } = await userC.client
      .from("items")
      .insert({ space_id: (await userC.client.from("space_members").select("space_id").single()).data!.space_id, kind: "restaurant", source: "manual", title: "Outro espaço" })
      .select("id")
      .single();
    const { data, error } = await userB.client
      .from("entries")
      .update({ item_id: other!.id })
      .eq("id", entryB)
      .select();
    expect(error !== null || data?.length === 0).toBe(true);
    const { data: still } = await admin.from("entries").select("item_id").eq("id", entryB).single();
    expect(still!.item_id).toBe(itemId);
  });

  it("autor edita prato e comentário da própria visita", async () => {
    const { data, error } = await userB.client
      .from("entries")
      .update({ note: "Voltaria" })
      .eq("id", entryB)
      .select();
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("user_a não edita a visita de user_b", async () => {
    const { data } = await userA.client
      .from("entries")
      .update({ note: "x" })
      .eq("id", entryB)
      .select();
    expect(data).toEqual([]);
  });
});

describe("fotos", () => {
  it("membro sobe foto; quem é de outro espaço não assina a URL", async () => {
    const path = `${spaceId}/${itemId}/x.jpg`;
    const up = await userA.client.storage
      .from("photos")
      .upload(path, new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" }));
    expect(up.error).toBeNull();
    const own = await userB.client.storage.from("photos").createSignedUrl(path, 60);
    expect(own.error).toBeNull();
    const other = await userC.client.storage.from("photos").createSignedUrl(path, 60);
    expect(other.error).not.toBeNull();
  });
});

describe("apagar", () => {
  it("apagar o item apaga as visitas", async () => {
    const { error } = await userA.client.from("items").delete().eq("id", itemId);
    expect(error).toBeNull();
    const { data } = await admin.from("entries").select("id").eq("item_id", itemId);
    expect(data).toEqual([]);
  });
});
