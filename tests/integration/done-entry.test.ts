import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceId: string;

const todaySP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceId = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  await userC.client.rpc("create_space", {});
});

afterAll(cleanup);

const insert = async (kind: string, status: "want" | "done") =>
  (
    await userA.client
      .from("items")
      .insert({ space_id: spaceId, kind, source: "manual", title: `${kind} ${status}`, status })
      .select("id")
      .single()
  ).data!.id;

const entriesOf = async (id: string) =>
  (await userA.client.from("entries").select("date, author_id").eq("item_id", id)).data ?? [];

describe("item feito ganha registro", () => {
  it("experiência criada como feita tem 1 registro de hoje de user_a", async () => {
    const rows = await entriesOf(await insert("experience", "done"));
    expect(rows).toEqual([{ date: todaySP(), author_id: userA.id }]);
  });

  it("filme manual criado como assistido tem 1 registro", async () => {
    expect(await entriesOf(await insert("movie", "done"))).toHaveLength(1);
  });

  it("restaurante want → 0; user_b move para done → 1, autor user_b", async () => {
    const id = await insert("restaurant", "want");
    expect(await entriesOf(id)).toHaveLength(0);
    await userB.client.from("items").update({ status: "done" }).eq("id", id);
    const rows = await entriesOf(id);
    expect(rows).toHaveLength(1);
    expect(rows[0].author_id).toBe(userB.id);
  });

  it("voltar para want e de novo done não cria outro", async () => {
    const id = await insert("experience", "done");
    await userA.client.from("items").update({ status: "want" }).eq("id", id);
    await userA.client.from("items").update({ status: "done" }).eq("id", id);
    expect(await entriesOf(id)).toHaveLength(1);
  });
});

describe("rating_authors_many", () => {
  it("devolve os autores por item e nada para quem é de fora", async () => {
    const a = await insert("experience", "done");
    const b = await insert("movie", "done");
    for (const [user, id] of [[userA, a], [userB, b]] as const) {
      const { error } = await user.client
        .from("ratings")
        .upsert({ item_id: id, space_id: spaceId, criteria: { nota: 4 } }, { onConflict: "item_id,author_id" });
      if (error) throw error;
    }
    const { data } = await userA.client.rpc("rating_authors_many", { p_item_ids: [a, b] });
    expect(data).toEqual(
      expect.arrayContaining([
        { item_id: a, author_id: userA.id },
        { item_id: b, author_id: userB.id },
      ]),
    );
    const outsider = await userC.client.rpc("rating_authors_many", { p_item_ids: [a, b] });
    expect(outsider.data).toEqual([]);
  });
});
