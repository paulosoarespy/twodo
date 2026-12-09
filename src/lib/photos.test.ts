import { describe, expect, it } from "vitest";
import { fitWithin, photoPath, validatePhoto } from "./photos";

const MSG = "Foto até 5 MB (JPG, PNG, WEBP ou HEIC)";
const file = (size: number, type: string) => new File([new Uint8Array(size)], "f", { type });

describe("validatePhoto", () => {
  it("recusa acima de 5 MB", () => {
    expect(validatePhoto(file(5 * 1024 * 1024 + 1, "image/jpeg"))).toBe(MSG);
  });
  it("recusa GIF", () => {
    expect(validatePhoto(file(10, "image/gif"))).toBe(MSG);
  });
  it("aceita JPEG de 1 MB, sem arquivo e arquivo vazio", () => {
    expect(validatePhoto(file(1024 * 1024, "image/jpeg"))).toBeNull();
    expect(validatePhoto(null)).toBeNull();
    expect(validatePhoto(file(0, ""))).toBeNull();
  });
});

describe("photoPath", () => {
  it("monta espaço/item/visita/uuid.ext", () => {
    expect(photoPath("s", "i", "e", "webp")).toMatch(/^s\/i\/e\/[0-9a-f-]{36}\.webp$/);
  });
});

describe("fitWithin", () => {
  it("reduz o lado maior para o limite, mantendo a proporção", () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });
  it("não aumenta foto pequena", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});
