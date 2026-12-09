import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/items", () => ({ addPlace: vi.fn() }));
import { PlaceSearch } from "./place-search";
import { resetNearForTests } from "@/lib/places/near-client";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

async function search(text: string, attribution: string | null = null) {
  render(<PlaceSearch attribution={attribution} />);
  await userEvent.type(screen.getByRole("searchbox", { name: "Buscar restaurante" }), text);
  await userEvent.click(screen.getByRole("button", { name: "Buscar" }));
}

describe("PlaceSearch", () => {
  it("menos de 2 letras não chama a API", async () => {
    await search("a");
    expect(await screen.findByText("Digite pelo menos 2 letras.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("503 mostra a mensagem e o link de cadastro manual", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: "Busca indisponível agora. Cadastre manualmente." }), {
        status: 503,
      }),
    );
    await search("pizza");
    expect(
      await screen.findByText("Busca indisponível agora. Cadastre manualmente."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Cadastrar manualmente" }).length).toBeGreaterThan(0);
  });

  it("mostra os resultados com nome, endereço e nota do Google", async () => {
    const place = (id: string, title: string) => ({
      external_id: id,
      title,
      image_url: null,
      metadata: { address: `Rua ${id}`, google_rating: 4.5, category: null },
    });
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ results: [place("1", "Cantina"), place("2", "Pizzaria")] })),
    );
    await search("pizza");
    expect(await screen.findByText("Cantina")).toBeInTheDocument();
    expect(screen.getByText("Pizzaria")).toBeInTheDocument();
    expect(screen.getByText("Rua 1")).toBeInTheDocument();
    expect(screen.getAllByText("4,5")).toHaveLength(2);
  });

  it("resultado do Geoapify sem foto nem nota mostra placeholder e não mostra Google", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              source: "geoapify",
              external_id: "g1",
              title: "Lanchonete",
              image_url: null,
              metadata: { address: "Rua G", google_rating: null, category: "Lanchonete" },
            },
          ],
        }),
      ),
    );
    await search("lanche", "Dados © OpenStreetMap");
    expect(await screen.findByText("Rua G")).toBeInTheDocument();
    expect(screen.getAllByText("Lanchonete")).toHaveLength(2);
    expect(screen.queryByText(/Google/)).not.toBeInTheDocument();
    expect(screen.getByTestId("place-placeholder")).toBeInTheDocument();
  });

  it("mostra a atribuição quando recebida", () => {
    render(<PlaceSearch attribution="Dados © OpenStreetMap" />);
    expect(screen.getByText("Dados © OpenStreetMap")).toBeInTheDocument();
  });

  it("sem atribuição não mostra OpenStreetMap", () => {
    render(<PlaceSearch />);
    expect(screen.queryByText(/OpenStreetMap/)).not.toBeInTheDocument();
  });
});

describe("PlaceSearch perto de vocês", () => {
  const geo = { getCurrentPosition: vi.fn() };
  afterEach(() => {
    sessionStorage.clear();
    resetNearForTests();
    geo.getCurrentPosition.mockReset();
    vi.unstubAllGlobals();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("com o ponto guardado, manda near na busca", async () => {
    sessionStorage.setItem("twodo:near", "-47.93,-19.75");
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ results: [] })));
    await search("pizza");
    expect(String(fetchMock.mock.calls[0][0])).toContain("near=-47.93%2C-19.75");
  });

  it("ao focar a busca, pede a localização uma vez e guarda arredondada", async () => {
    vi.stubGlobal("navigator", { ...navigator, geolocation: geo });
    geo.getCurrentPosition.mockImplementation((ok: PositionCallback) =>
      ok({ coords: { longitude: -47.9319, latitude: -19.7483 } } as GeolocationPosition),
    );
    render(<PlaceSearch />);
    const box = screen.getByRole("searchbox", { name: "Buscar restaurante" });
    await userEvent.click(box);
    await userEvent.tab();
    await userEvent.click(box);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem("twodo:near")).toBe("-47.93,-19.75");
  });

  it("localização negada: busca sem near e sem aviso", async () => {
    vi.stubGlobal("navigator", { ...navigator, geolocation: geo });
    geo.getCurrentPosition.mockImplementation((_ok: PositionCallback, fail: PositionErrorCallback) =>
      fail({ code: 1 } as GeolocationPositionError),
    );
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ results: [] })));
    await search("pizza");
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("near=");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("PlaceSearch limpar", () => {
  it("o x limpa o texto e os resultados", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ results: [{ source: "geoapify", external_id: "g1", title: "Cantina", image_url: null, metadata: { address: null, google_rating: null, google_ratings_count: null, category: null, maps_url: null, lat: null, lng: null, photo_name: null } }] })),
    );
    await search("pizza");
    expect(await screen.findByText("Cantina")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(screen.queryByText("Cantina")).toBeNull();
  });
});
