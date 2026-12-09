import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SearchableList } from "./searchable-list";

const items = [
  { id: "1", title: "Amélie" },
  { id: "2", title: "Duna" },
];

function setup() {
  render(
    <SearchableList items={items} placeholder="Buscar filme" layout="list" render={(i) => <span>{i.title}</span>}>
      <p>conteúdo da aba</p>
    </SearchableList>,
  );
  return screen.getByRole("searchbox");
}

describe("SearchableList", () => {
  it("filtra sem diferenciar acento nem maiúscula", () => {
    fireEvent.change(setup(), { target: { value: "ame" } });
    expect(screen.getByText("Amélie")).toBeTruthy();
    expect(screen.queryByText("Duna")).toBeNull();
  });

  it("sem resultado, oferece limpar a busca", () => {
    fireEvent.change(setup(), { target: { value: "xyz" } });
    expect(screen.getByText("Nada com “xyz”")).toBeTruthy();
    // O texto visível é o do estado vazio; o "x" do campo só tem aria-label.
    fireEvent.click(screen.getByText("Limpar busca"));
    expect(screen.getByText("conteúdo da aba")).toBeTruthy();
  });
});
