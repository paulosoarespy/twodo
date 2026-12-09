import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { SearchField } from "./search-field";

function Harness({ initial = "" }: { initial?: string }) {
  const [v, setV] = useState(initial);
  return <SearchField value={v} onChange={setV} placeholder="Buscar filme" label="Buscar filme" />;
}

describe("SearchField", () => {
  it("sem texto, não mostra o botão de limpar", () => {
    render(<Harness />);
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
  });

  it("com texto, o x limpa e mantém o foco no campo", () => {
    render(<Harness />);
    const input = screen.getByRole("searchbox", { name: "Buscar filme" }) as HTMLInputElement;
    input.focus();
    fireEvent.change(input, { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
  });

  it("a pílula inteira é a área de toque do campo (label em volta)", () => {
    render(<Harness />);
    expect(screen.getByRole("searchbox", { name: "Buscar filme" }).closest("label")).not.toBeNull();
  });
});
