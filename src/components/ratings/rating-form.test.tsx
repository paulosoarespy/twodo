import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/ratings", () => ({ saveRating: vi.fn(async () => ({})) }));
import { RatingForm } from "./rating-form";

describe("RatingForm", () => {
  it("consistência bloqueada com 2 visitas", () => {
    render(<RatingForm itemId="i" visitCount={2} kind="restaurant" />);
    expect(screen.getByText("Libera depois de 3 visitas (faltam 1)")).toBeInTheDocument();
    for (const radio of screen.getAllByRole("radio", { name: /Consistência/ })) {
      expect(radio).toBeDisabled();
    }
  });

  it("consistência liberada com 3 visitas", () => {
    render(<RatingForm itemId="i" visitCount={3} kind="restaurant" />);
    for (const radio of screen.getAllByRole("radio", { name: /Consistência/ })) {
      expect(radio).toBeEnabled();
    }
  });

  it("enviar sem comida mostra erro", async () => {
    render(<RatingForm itemId="i" visitCount={1} kind="restaurant" />);
    await userEvent.click(screen.getByRole("radio", { name: "Ambiente 4" }));
    await userEvent.click(screen.getByRole("radio", { name: "Atendimento 4" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar avaliação" }));
    expect(await screen.findByText("Dê nota para ambiente, comida e atendimento")).toBeInTheDocument();
  });
});

describe("RatingForm de filme", () => {
  const pick = (name: string) => userEvent.click(screen.getByRole("radio", { name }));

  it("a média aparece na hora e ignora o que não se aplica", async () => {
    render(<RatingForm itemId="i" visitCount={1} kind="movie" />);
    expect(screen.getByRole("status")).toHaveTextContent("–");
    await pick("Fotografia 5");
    await pick("Música 4");
    await pick("Suspense 1");
    expect(screen.getByRole("status")).toHaveTextContent("3,3");
    await pick("Suspense: não se aplica");
    expect(screen.getByRole("status")).toHaveTextContent("4,5");
  });

  it("só suspense e plot twist têm Não se aplica", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="movie" />);
    expect(screen.getAllByRole("radio", { name: /não se aplica/ }).map((r) => r.getAttribute("name"))).toEqual([
      "suspense",
      "plot_twist",
    ]);
  });

  it("critério sem resposta mostra erro", async () => {
    render(<RatingForm itemId="i" visitCount={1} kind="movie" />);
    await pick("Fotografia 5");
    await userEvent.click(screen.getByRole("button", { name: "Salvar avaliação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Dê nota para todos os critérios");
  });

  it("ao editar, o critério ausente volta como não se aplica", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="movie" initial={{ fotografia: 5, musica: 4, atores: 3 }} />);
    expect(screen.getByRole("radio", { name: "Suspense: não se aplica" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Atores 3" })).toBeChecked();
  });

  it("nota antiga avisa que a média passa a valer", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="movie" initial={{ nota: 4 }} />);
    expect(screen.getByText(/Sua nota antiga é 4/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("–");
  });
});

describe("RatingForm por tipo", () => {
  it("experiência mostra a nota única", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="experience" />);
    expect(screen.queryByText(/ambiente/i)).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });
  it("restaurante mostra ambiente, comida e atendimento", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="restaurant" />);
    for (const t of [/ambiente/i, /comida/i, /atendimento/i]) expect(screen.getAllByText(t).length).toBeGreaterThan(0);
  });
});
