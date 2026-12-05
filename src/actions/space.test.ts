import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { spaceErrorMessage } from "@/lib/space-errors";

describe("spaceErrorMessage", () => {
  it("traduz os erros das funções do banco", () => {
    expect(spaceErrorMessage({ message: "already_member" })).toBe("Você já participa de um espaço");
    expect(spaceErrorMessage({ message: "space_full" })).toBe("Este espaço já está completo");
    expect(spaceErrorMessage({ message: "invite_not_found" })).toBe("Convite não encontrado");
    expect(spaceErrorMessage({ message: "connection refused" })).toBe(
      "Algo deu errado. Tente de novo.",
    );
  });
});
