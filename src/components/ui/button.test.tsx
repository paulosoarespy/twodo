import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, buttonVariants } from "./button";

describe("buttonVariants v2", () => {
  it("principal: cor do usuário, texto branco, pílula", () => {
    const c = buttonVariants();
    expect(c).toContain("bg-primary");
    expect(c).toContain("text-white");
    expect(c).toContain("rounded-full");
  });

  it("não afunda: responde com opacidade", () => {
    const c = buttonVariants();
    expect(c).toContain("active:opacity-80");
    expect(c).not.toContain("translate-y");
    expect(c).not.toContain("scale");
  });

  it("vidro usa o utilitário glass", () => {
    expect(buttonVariants({ variant: "glass" })).toContain("glass");
  });

  it("perigo é vermelho sólido com texto branco", () => {
    const c = buttonVariants({ variant: "destructive" });
    expect(c).toContain("bg-destructive");
    expect(c).toContain("text-white");
    expect(c).not.toContain("/10");
  });

  it("renderiza com nome acessível", () => {
    render(<Button>Salvar</Button>);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeTruthy();
  });
});
