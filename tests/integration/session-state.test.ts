import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

type State = {
  profile: { id: string } | null;
  space: { id: string; invite_code: string } | null;
  members: { id: string; display_name: string | null; shape: string; color: string | null }[];
};

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let userD: TestUser;
let spaceId: string;

beforeAll(async () => {
  [userA, userB, userC, userD] = await Promise.all(
    ["user_a", "user_b", "user_c", "user_d"].map((n) => createTestUser(n)),
  );
  const { data } = await userA.client.rpc("create_space", {});
  spaceId = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  await userD.client.rpc("create_space", {});
});

afterAll(cleanup);

async function state(u: TestUser): Promise<State> {
  const { data, error } = await u.client.rpc("session_state");
  expect(error).toBeNull();
  return data as unknown as State;
}

describe("session_state", () => {
  it("devolve o próprio perfil, o espaço e os 2 membros na ordem de entrada", async () => {
    const s = await state(userB);
    expect(s.profile?.id).toBe(userB.id);
    expect(s.space?.id).toBe(spaceId);
    expect(s.members.map((m) => m.id)).toEqual([userA.id, userB.id]);
    expect(s.members[0]).toHaveProperty("shape");
    expect(s.members[0]).toHaveProperty("color");
  });

  it("usuário sem espaço recebe espaço nulo e membros vazios", async () => {
    const s = await state(userC);
    expect(s.profile?.id).toBe(userC.id);
    expect(s.space).toBeNull();
    expect(s.members).toEqual([]);
  });

  it("não traz dados de outro espaço", async () => {
    const s = await state(userD);
    expect(s.space?.id).not.toBe(spaceId);
    expect(s.members.map((m) => m.id)).toEqual([userD.id]);
  });
});
