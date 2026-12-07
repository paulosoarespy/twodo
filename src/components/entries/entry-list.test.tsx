import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EntryList, type EntryView } from "./entry-list";

const author = { id: "b", display_name: "user_b", icon: "🐼", color: "#FF97D2" };
const entry = (over: Partial<EntryView> = {}): EntryView => ({
  id: "e1",
  date: "2026-12-05",
  dish: "Lasanha",
  note: "Muito bom",
  negative: false,
  photo_url: null,
  author,
  ...over,
});

describe("EntryList", () => {
  it("mostra data, prato e autor na cor dele", () => {
    render(<EntryList entries={[entry()]} />);
    expect(screen.getByText("05/12/2026")).toBeInTheDocument();
    expect(screen.getByText("Lasanha")).toBeInTheDocument();
    expect(screen.getByText(/user_b/)).toBeInTheDocument();
    expect(screen.getByText(/🐼/)).toBeInTheDocument();
    expect(screen.getByTestId("author-dot")).toHaveStyle({ backgroundColor: "#FF97D2" });
  });

  it("visita negativa tem o selo", () => {
    render(<EntryList entries={[entry({ negative: true })]} />);
    expect(screen.getByText("Ponto negativo")).toBeInTheDocument();
  });

  it("lista vazia", () => {
    render(<EntryList entries={[]} />);
    expect(screen.getByText("Nenhuma visita ainda")).toBeInTheDocument();
  });
});
