import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceA: string;
let filmF: string;
let filmG: string;

const item = async (user: TestUser, space: string, kind = "movie", title = kind) =>
  (
    await user.client
      .from("items")
      .insert({ space_id: space, kind, source: "manual", title })
      .select("id")
      .single()
  ).data!.id;

const swipe = (user: TestUser, id: string, choice: string) =>
  user.client.rpc("swipe", { p_item_id: id, p_choice: choice });
const matches = async (user: TestUser, kind = "movie") =>
  ((await user.client.rpc("space_matches", { p_kind: kind })).data ?? []).map((i) => i.id);
const queue = async (user: TestUser, kind = "movie") =>
  ((await user.client.rpc("swipe_queue", { p_kind: kind })).data ?? []).map((i) => i.id);

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceA = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  await userC.client.rpc("create_space", {});
  filmF = await item(userA, spaceA, "movie", "F");
  filmG = await item(userA, spaceA, "movie", "G");
});

afterAll(cleanup);

describe("match", () => {
  it("curtir sozinho não revela nada ao outro", async () => {
    const r = await swipe(userA, filmF, "like");
    expect(r.error).toBeNull();
    expect(r.data).toBe(false);
    const seen = await userB.client.from("swipes").select("author_id").eq("item_id", filmF);
    expect(seen.data).toEqual([]);
    expect(await matches(userA)).toEqual([]);
  });

  it("os dois curtem: deu match para os dois", async () => {
    const r = await swipe(userB, filmF, "like");
    expect(r.data).toBe(true);
    expect(await matches(userA)).toEqual([filmF]);
    expect(await matches(userB)).toEqual([filmF]);
  });

  it("passar desfaz o match", async () => {
    await swipe(userB, filmF, "pass");
    expect(await matches(userA)).toEqual([]);
    await swipe(userB, filmF, "like");
    expect(await matches(userA)).toEqual([filmF]);
  });

  it("fila traz só o que eu ainda não escolhi", async () => {
    expect(await queue(userA)).toEqual([filmG]);
    expect(await queue(userB)).toEqual([filmG]);
    expect(await queue(userA, "restaurant")).toEqual([]);
  });

  it("quem é de fora não faz swipe nem vê matches", async () => {
    const r = await swipe(userC, filmF, "like");
    expect(r.error?.message).toContain("item_not_found");
    expect(await matches(userC)).toEqual([]);
  });

  it("escolha inválida é recusada", async () => {
    const r = await swipe(userA, filmG, "talvez");
    expect(r.error?.message).toContain("invalid_choice");
  });

  it("item feito sai do match", async () => {
    await userA.client.from("entries").insert({ item_id: filmF, space_id: spaceA });
    expect(await matches(userA)).toEqual([]);
  });

  it("apagar o item apaga os swipes", async () => {
    const h = await item(userA, spaceA, "movie", "H");
    await swipe(userA, h, "like");
    await userA.client.from("items").delete().eq("id", h);
    const mine = await userA.client.from("swipes").select("item_id").eq("item_id", h);
    expect(mine.data).toEqual([]);
  });
});
