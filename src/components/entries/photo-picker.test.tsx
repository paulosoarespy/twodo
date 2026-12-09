import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { PhotoPicker, type PickedPhoto } from "./photo-picker";

const photo = (name: string) => new File([new Uint8Array(10)], name, { type: "image/jpeg" });

function Harness({ max = 10 }: { max?: number }) {
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  return <PhotoPicker photos={photos} onChange={setPhotos} max={max} />;
}

afterEach(cleanup);

describe("PhotoPicker", () => {
  it("escolher 3 fotos mostra 3 miniaturas e '3 de 10'; tirar uma deixa 2", async () => {
    render(<Harness />);
    await userEvent.upload(screen.getByLabelText("Adicionar fotos"), [photo("a.jpg"), photo("b.jpg"), photo("c.jpg")]);
    expect(screen.getAllByRole("img")).toHaveLength(3);
    expect(screen.getByText("3 de 10")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tirar foto 2" }));
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(screen.getByText("2 de 10")).toBeInTheDocument();
  });

  it("passou do limite: fica com as primeiras e avisa", async () => {
    render(<Harness max={2} />);
    await userEvent.upload(screen.getByLabelText("Adicionar fotos"), [photo("a.jpg"), photo("b.jpg"), photo("c.jpg")]);
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent("Até 2 fotos por pessoa. 1 ficou de fora.");
    expect(screen.queryByLabelText("Adicionar fotos")).toBeNull();
  });
});
