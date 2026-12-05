import { describe, expect, it } from "vitest";
import { resolveDestination, safeNext } from "./routing";

const out = { signedIn: false, onboarded: false, hasSpace: false };
const fresh = { signedIn: true, onboarded: false, hasSpace: false };
const noSpace = { signedIn: true, onboarded: true, hasSpace: false };
const ready = { signedIn: true, onboarded: true, hasSpace: true };

describe("resolveDestination", () => {
  it("manda quem não está logado para o login, guardando o destino", () => {
    expect(resolveDestination(out, "/")).toBe("/login?next=%2F");
    expect(resolveDestination(out, "/convite/ABC234")).toBe(
      "/login?next=%2Fconvite%2FABC234",
    );
  });

  it("deixa quem não está logado ficar no login e no callback", () => {
    expect(resolveDestination(out, "/login")).toBeNull();
    expect(resolveDestination(out, "/auth/callback")).toBeNull();
  });

  it("manda quem não fez onboarding para o onboarding", () => {
    expect(resolveDestination(fresh, "/")).toBe("/onboarding?next=%2F");
    expect(resolveDestination(fresh, "/convite/ABC234")).toBe(
      "/onboarding?next=%2Fconvite%2FABC234",
    );
    expect(resolveDestination(fresh, "/onboarding")).toBeNull();
  });

  it("manda quem não tem espaço para /espaco, mas deixa abrir convite", () => {
    expect(resolveDestination(noSpace, "/")).toBe("/espaco");
    expect(resolveDestination(noSpace, "/espaco")).toBeNull();
    expect(resolveDestination(noSpace, "/convite/ABC234")).toBeNull();
    expect(resolveDestination(noSpace, "/onboarding")).toBe("/espaco");
  });

  it("tira quem já está pronto das telas de entrada", () => {
    for (const path of ["/login", "/onboarding", "/espaco"]) {
      expect(resolveDestination(ready, path)).toBe("/");
    }
    expect(resolveDestination(ready, "/")).toBeNull();
    expect(resolveDestination(ready, "/convite/ABC234")).toBeNull();
  });
});

describe("safeNext", () => {
  it("aceita só caminhos internos", () => {
    expect(safeNext("/convite/ABC234")).toBe("/convite/ABC234");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext(null)).toBe("/");
    expect(safeNext("")).toBe("/");
  });

  it("rejeita caracteres de controle que o navegador remove da URL", () => {
    expect(safeNext("/\t/evil.com")).toBe("/");
    expect(safeNext("/\n/evil.com")).toBe("/");
    expect(safeNext("/\u0000x")).toBe("/");
  });
});
