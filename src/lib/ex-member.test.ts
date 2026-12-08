import { describe, expect, it } from "vitest";
import { authorOf, memberColor, type Member } from "@/lib/members";

const a: Member = { id: "a", display_name: "user_a", shape: "flor", color: "#FF2FD0" };

describe("ex-membro", () => {
  it("autor fora dos membros vira ex-membro, sem nome nem cor antiga", () => {
    const m = authorOf("b", [a]);
    expect(m.ex).toBe(true);
    expect(m.display_name).toBe("Ex-membro");
    expect(m.color).toBeNull();
    expect(memberColor(m)).toBe("var(--neutro-400)");
  });

  it("autor nulo (conta apagada) vira ex-membro", () => {
    expect(authorOf(null, [a]).ex).toBe(true);
  });

  it("membro atual mantém a cor dele", () => {
    const m = authorOf("a", [a]);
    expect(m).toBe(a);
    expect(memberColor(m)).not.toContain("neutro");
  });
});
