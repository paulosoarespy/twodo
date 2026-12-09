import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceA: string;
let spaceC: string;

const item = async (user: TestUser, space: string, title: string, kind = "movie") =>
  (
    await user.client
      .from("items")
      .insert({ space_id: space, kind, source: "manual", title })
      .select("id")
      .single()
  ).data!.id;

const swipe = (user: TestUser, id: string, choice: "like" | "pass") =>
  user.client.rpc("swipe", { p_item_id: id, p_choice: choice });
const unseen = async (user: TestUser) =>
  ((await user.client.rpc("unseen_matches")).data ?? []).map((i) => i.id);
const mark = (user: TestUser, ids: string[]) => user.client.rpc("mark_matches_seen", { p_item_ids: ids });

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceA = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  spaceC = (await userC.client.rpc("create_space", {})).data!.id;
});

afterAll(cleanup);

describe("matches não vistos", () => {
  it("quem deu o último like já viu; o outro vê na próxima abertura", async () => {
    const f = await item(userA, spaceA, "F");
    await swipe(userA, f, "like");
    const r = await swipe(userB, f, "like");
    expect(r.data).toBe(true);
    expect(await unseen(userA)).toEqual([f]);
    expect(await unseen(userB)).toEqual([]);
  });

  it("marcar como visto tira da lista, e marcar de novo não dá erro", async () => {
    const ids = await unseen(userA);
    expect((await mark(userA, ids)).error).toBeNull();
    expect((await mark(userA, ids)).error).toBeNull();
    expect(await unseen(userA)).toEqual([]);
  });

  it("vale para todos os tipos, mais recente primeiro", async () => {
    const r1 = await item(userA, spaceA, "R1", "restaurant");
    const e1 = await item(userA, spaceA, "E1", "experience");
    await swipe(userB, r1, "like");
    await swipe(userA, r1, "like");
    await swipe(userB, e1, "like");
    await swipe(userA, e1, "like");
    expect(await unseen(userB)).toEqual([e1, r1]);
    await mark(userB, [e1, r1]);
  });

  it("match desfeito antes de o outro ver não aparece", async () => {
    const h = await item(userA, spaceA, "H");
    await swipe(userB, h, "like");
    await swipe(userA, h, "like");
    expect(await unseen(userB)).toEqual([h]);
    await swipe(userA, h, "pass");
    expect(await unseen(userB)).toEqual([]);
  });

  it("item apagado some", async () => {
    const g = await item(userA, spaceA, "G");
    await swipe(userB, g, "like");
    await swipe(userA, g, "like");
    expect(await unseen(userB)).toEqual([g]);
    await userA.client.from("items").delete().eq("id", g);
    expect(await unseen(userB)).toEqual([]);
  });

  it("ninguém de fora marca nem lê o que o casal viu", async () => {
    const k = await item(userA, spaceA, "K");
    await swipe(userB, k, "like");
    await swipe(userA, k, "like");
    expect((await mark(userC, [k])).error).toBeNull();
    const { data } = await admin.from("match_seen").select("user_id").eq("item_id", k);
    expect((data ?? []).map((r) => r.user_id)).toEqual([userA.id]);
    expect((await userC.client.from("match_seen").select("item_id")).data).toEqual([]);
    expect((await userB.client.from("match_seen").select("user_id").eq("item_id", k)).data).toEqual([]);
  });

  it("troca de par: quem ficou recebe o match com a pessoa nova", async () => {
    const x = await item(userA, spaceA, "X");
    await swipe(userB, x, "like");
    await swipe(userA, x, "like");
    expect(await unseen(userA)).not.toContain(x);
    expect((await userB.client.rpc("leave_space", { p_user: userB.id })).error).toBeNull();
    const { data: sp } = await userA.client.from("spaces").select("invite_code").eq("id", spaceA).single();
    const userD = await createTestUser("user_d");
    expect((await userD.client.rpc("join_space", { p_code: sp!.invite_code })).error).toBeNull();
    expect((await swipe(userD, x, "like")).data).toBe(true);
    expect(await unseen(userA)).toContain(x);
    expect(await unseen(userD)).not.toContain(x);
  });

  it("espaço com uma pessoa só: nada, sem erro", async () => {
    await item(userC, spaceC, "Sozinho");
    const r = await userC.client.rpc("unseen_matches");
    expect(r.error).toBeNull();
    expect(r.data).toEqual([]);
  });
});
