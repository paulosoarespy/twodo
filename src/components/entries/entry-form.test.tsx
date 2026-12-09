import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const addEntry = vi.fn();
const saveEntryNote = vi.fn();
const addEntryPhotos = vi.fn();
vi.mock("@/actions/entries", () => ({
  addEntry: (...a: unknown[]) => addEntry(...a),
  saveEntryNote: (...a: unknown[]) => saveEntryNote(...a),
  addEntryPhotos: (...a: unknown[]) => addEntryPhotos(...a),
}));
vi.mock("@/lib/resize-image", () => ({ resizeImage: async (f: File) => f }));
import { EntryForm } from "./entry-form";

const photo = (name: string) => new File([new Uint8Array(10)], name, { type: "image/jpeg" });

beforeEach(() => {
  addEntry.mockReset().mockResolvedValue({ id: "e1" });
  saveEntryNote.mockReset().mockResolvedValue({});
  addEntryPhotos.mockReset().mockImplementation(async () => ({ saved: 1, failed: [] }));
});
afterEach(cleanup);

describe("EntryForm", () => {
  it("data vem com hoje e os campos existem", () => {
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    expect(screen.getByLabelText("Data")).toHaveValue("2026-12-05");
    expect(screen.getByLabelText("Prato")).toBeInTheDocument();
    expect(screen.getByLabelText("Comentário")).toBeInTheDocument();
    expect(screen.getByLabelText("Teve algo ruim?")).toBeInTheDocument();
    expect(screen.getByLabelText("Adicionar fotos")).toBeInTheDocument();
  });

  it("'Ontem' preenche a data de ontem", async () => {
    render(<EntryForm itemId="i1" today="2026-12-01" />);
    await userEvent.click(screen.getByRole("button", { name: "Ontem" }));
    expect(screen.getByLabelText("Data")).toHaveValue("2026-11-30");
    await userEvent.click(screen.getByRole("button", { name: "Hoje" }));
    expect(screen.getByLabelText("Data")).toHaveValue("2026-12-01");
  });

  it("data no futuro mostra erro e não envia", async () => {
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    const date = screen.getByLabelText("Data");
    await userEvent.clear(date);
    await userEvent.type(date, "2026-12-06");
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(await screen.findByText("A data não pode ser no futuro")).toBeInTheDocument();
    expect(addEntry).not.toHaveBeenCalled();
  });

  it("salvar sem comentário nem foto cria só a visita", async () => {
    const onDone = vi.fn();
    render(<EntryForm itemId="i1" today="2026-12-05" onDone={onDone} />);
    await userEvent.click(screen.getByLabelText("Teve algo ruim?"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(addEntry).toHaveBeenCalledWith("i1", "2026-12-05", true);
    expect(saveEntryNote).not.toHaveBeenCalled();
    expect(addEntryPhotos).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledWith("e1");
  });

  it("com comentário e fotos: cria a visita, salva o comentário e envia uma foto por vez", async () => {
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    await userEvent.type(screen.getByLabelText("Prato"), "Risoto");
    await userEvent.type(screen.getByLabelText("Comentário"), "Ótimo");
    await userEvent.upload(screen.getByLabelText("Adicionar fotos"), [photo("a.jpg"), photo("b.jpg")]);
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(saveEntryNote).toHaveBeenCalledWith("e1", { note: "Ótimo", dish: "Risoto" });
    expect(addEntryPhotos).toHaveBeenCalledTimes(2);
    const sent = addEntryPhotos.mock.calls.map(([, fd]) => (fd as FormData).getAll("photos").map((f) => (f as File).name));
    expect(sent).toEqual([["a.jpg"], ["b.jpg"]]);
  });

  it("uma foto falha (de 4): as outras ficam salvas, a tela diz qual falhou e tentar de novo não cria outra visita", async () => {
    addEntryPhotos.mockImplementation(async (_id: string, fd: FormData) =>
      (fd.get("photos") as File).name === "c.jpg" ? { saved: 0, failed: ["c.jpg"] } : { saved: 1, failed: [] },
    );
    const onDone = vi.fn();
    render(<EntryForm itemId="i1" today="2026-12-05" onDone={onDone} />);
    await userEvent.upload(screen.getByLabelText("Adicionar fotos"), ["a", "b", "c", "d"].map((n) => photo(`${n}.jpg`)));
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(addEntryPhotos).toHaveBeenCalledTimes(4);
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para enviar: c.jpg. As outras fotos foram salvas.");
    expect(onDone).not.toHaveBeenCalled();

    addEntryPhotos.mockClear().mockResolvedValue({ saved: 1, failed: [] });
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(addEntry).toHaveBeenCalledTimes(1);
    expect(addEntryPhotos).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith("e1");
  });

  it("foto que continua grande depois de reduzir não sobe e a tela diz o motivo", async () => {
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.jpg", { type: "image/jpeg" });
    await userEvent.upload(screen.getByLabelText("Adicionar fotos"), [photo("a.jpg"), big]);
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(addEntryPhotos).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não deu para enviar: grande.jpg (foto acima de 5 MB ou formato não aceito). As outras fotos foram salvas.",
    );
  });

  it("motivo vindo do servidor aparece junto do nome", async () => {
    addEntryPhotos.mockResolvedValue({ saved: 0, failed: ["a.jpg"], reason: "limite de 10 fotos por pessoa" });
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    await userEvent.upload(screen.getByLabelText("Adicionar fotos"), [photo("a.jpg")]);
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para enviar: a.jpg (limite de 10 fotos por pessoa).");
  });

  it("visita que já existe: só o comentário e as fotos, sem data", async () => {
    render(<EntryForm itemId="i1" today="2026-12-05" entryId="e9" initialNote="Bom" initialDish="" />);
    expect(screen.queryByLabelText("Data")).toBeNull();
    expect(screen.getByLabelText("Comentário")).toHaveValue("Bom");
    await userEvent.clear(screen.getByLabelText("Comentário"));
    await userEvent.type(screen.getByLabelText("Comentário"), "Muito bom");
    await userEvent.click(screen.getByRole("button", { name: "Salvar comentário" }));
    expect(addEntry).not.toHaveBeenCalled();
    expect(saveEntryNote).toHaveBeenCalledWith("e9", { note: "Muito bom", dish: "" });
  });
});

describe("EntryForm de filme", () => {
  it("não tem prato nem ponto negativo", () => {
    render(<EntryForm itemId="i1" today="2026-12-05" kind="movie" />);
    expect(screen.queryByLabelText("Prato")).toBeNull();
    expect(screen.queryByLabelText("Teve algo ruim?")).toBeNull();
    expect(screen.getByRole("button", { name: "Marcar como assistido" })).toBeInTheDocument();
  });
});
