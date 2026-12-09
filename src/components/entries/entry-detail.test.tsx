import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const deleteEntry = vi.fn();
const deleteEntryPhoto = vi.fn();
vi.mock("@/actions/entries", () => ({
  deleteEntry: (...a: unknown[]) => deleteEntry(...a),
  deleteEntryPhoto: (...a: unknown[]) => deleteEntryPhoto(...a),
  addEntry: vi.fn(),
  saveEntryNote: vi.fn(),
  addEntryPhotos: vi.fn(),
}));
vi.mock("@/lib/resize-image", () => ({ resizeImage: async (f: File) => f }));
import { EntryDetailView } from "./entry-detail";
import type { EntryDetail } from "@/lib/entries";
import { EX_MEMBER } from "@/lib/members";

const userA = { id: "a", display_name: "user_a", shape: "hexagono" as const, color: "#2563EB" };
const userB = { id: "b", display_name: "user_b", shape: "flor" as const, color: "#FF2FD0" };

const detail = (over: Partial<EntryDetail> = {}): EntryDetail => ({
  id: "e1",
  date: "2026-12-05",
  negative: false,
  item: { id: "r1", title: "Cantina", kind: "restaurant" },
  author: userA,
  mine: true,
  notes: [
    { id: "n1", author: userA, note: "Ótimo", dish: "Risoto", mine: true },
    { id: "n2", author: userB, note: "Voltaria", dish: null, mine: false },
  ],
  photos: [],
  ...over,
});

beforeEach(() => {
  push.mockReset();
  deleteEntry.mockReset().mockResolvedValue({});
  deleteEntryPhoto.mockReset().mockResolvedValue({});
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(cleanup);

describe("EntryDetailView", () => {
  it("título com a data e os comentários dos dois na ordem", () => {
    render(<EntryDetailView entry={detail()} today="2026-12-09" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sábado, 5 de dezembro");
    const blocks = screen.getAllByTestId("entry-note");
    expect(blocks.map((b) => within(b).getByTestId("note-author").textContent)).toEqual(["user_a", "user_b"]);
    expect(within(blocks[0]).getByText("Risoto")).toBeInTheDocument();
    expect(within(blocks[1]).getByText("Voltaria")).toBeInTheDocument();
    expect(within(blocks[0]).getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(within(blocks[1]).queryByRole("button", { name: "Editar" })).toBeNull();
  });

  it("sem o seu comentário: 'Adicionar seu comentário' abre o formulário da visita", async () => {
    render(<EntryDetailView entry={detail({ mine: false, notes: [{ id: "n2", author: userB, note: "Voltaria", dish: null, mine: false }] })} today="2026-12-09" />);
    await userEvent.click(screen.getByRole("button", { name: "Adicionar seu comentário" }));
    expect(screen.getByLabelText("Comentário")).toHaveValue("");
    expect(screen.queryByLabelText("Data")).toBeNull();
  });

  it("5 fotos: 5 miniaturas; tocar abre em tela cheia com o contador", async () => {
    const photos = [1, 2, 3, 4, 5].map((i) => ({ id: `p${i}`, url: `https://x/${i}.webp`, author: i < 3 ? userA : userB, mine: i < 3 }));
    render(<EntryDetailView entry={detail({ photos })} today="2026-12-09" />);
    const thumbs = screen.getAllByRole("button", { name: /^Abrir foto/ });
    expect(thumbs).toHaveLength(5);
    await userEvent.click(thumbs[1]);
    const viewer = screen.getByRole("dialog", { name: "Fotos da visita" });
    expect(within(viewer).getByText("2 de 5")).toBeInTheDocument();
    expect(within(viewer).getByRole("button", { name: "Apagar foto" })).toBeInTheDocument();
  });

  it("autor nulo aparece como Ex-membro", () => {
    render(<EntryDetailView entry={detail({ notes: [{ id: "n9", author: EX_MEMBER, note: "Antigo", dish: null, mine: false }] })} today="2026-12-09" />);
    expect(screen.getByTestId("note-author")).toHaveTextContent("Ex-membro");
  });

  it("apagar a visita recusado pelo par mostra a mensagem e fica na tela", async () => {
    deleteEntry.mockResolvedValue({ error: "Essa visita tem comentário ou foto da outra pessoa. Ela precisa apagar o que colocou antes." });
    render(<EntryDetailView entry={detail()} today="2026-12-09" />);
    await userEvent.click(screen.getByRole("button", { name: "Apagar visita" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("da outra pessoa");
    expect(push).not.toHaveBeenCalled();
  });

  it("apagar a visita volta para o item; só quem registrou vê o botão", async () => {
    const { unmount } = render(<EntryDetailView entry={detail()} today="2026-12-09" />);
    await userEvent.click(screen.getByRole("button", { name: "Apagar visita" }));
    expect(deleteEntry).toHaveBeenCalledWith("e1");
    expect(push).toHaveBeenCalledWith("/restaurantes/r1");
    unmount();
    render(<EntryDetailView entry={detail({ mine: false })} today="2026-12-09" />);
    expect(screen.queryByRole("button", { name: "Apagar visita" })).toBeNull();
  });
});
