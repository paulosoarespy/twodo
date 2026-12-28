import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const fetchMock = vi.fn();
const published = (version: string) => fetchMock.mockImplementation(async () => Response.json({ version }));
const returnToApp = () => act(async () => void document.dispatchEvent(new Event("visibilitychange")));

async function setup() {
  const { UpdateBanner } = await import("./update-banner");
  const { UpdateSection } = await import("./update-section");
  await act(async () => void render(<><UpdateBanner /><UpdateSection /></>));
}

let now = 0;
beforeEach(() => {
  // O estado fica no módulo: cada teste começa com o app recém-aberto.
  vi.resetModules();
  vi.stubEnv("APP_VERSION", "v1");
  vi.stubGlobal("fetch", fetchMock.mockReset());
  now = 1_000_000;
  vi.spyOn(Date, "now").mockImplementation(() => now);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("na mesma versão, não avisa", async () => {
  published("v1");
  await setup();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Atualizar" })).toBeNull();
  expect(screen.getByText("Atualizada")).toBeInTheDocument();
});

it("avisa na Home e nos Ajustes ao voltar para o app depois de uma publicação", async () => {
  published("v1");
  await setup();
  published("v2");
  now += 60_000;
  await returnToApp();
  expect(screen.getAllByRole("button", { name: "Atualizar" })).toHaveLength(2);
  expect(screen.getByText("Tem versão nova do app")).toBeInTheDocument();
});

it("não consulta de novo antes de um minuto", async () => {
  published("v1");
  await setup();
  now += 59_000;
  await returnToApp();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("sem rede não avisa, e tenta de novo na volta seguinte", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  await setup();
  expect(screen.queryByRole("button", { name: "Atualizar" })).toBeNull();
  published("v2");
  await returnToApp();
  expect(screen.getAllByRole("button", { name: "Atualizar" })).toHaveLength(2);
});

it("sem versão no build (fora da Vercel), nem consulta", async () => {
  vi.stubEnv("APP_VERSION", "");
  await setup();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("o botão recarrega o app", async () => {
  const reload = vi.fn();
  vi.stubGlobal("location", { ...window.location, reload });
  published("v2");
  await setup();
  await userEvent.click(screen.getAllByRole("button", { name: "Atualizar" })[0]);
  expect(reload).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Atualizando…" })).toBeDisabled();
});
