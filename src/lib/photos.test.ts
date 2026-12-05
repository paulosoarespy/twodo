import { describe, expect, it } from "vitest";
import { photoPath, validatePhoto } from "./photos";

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
  it("monta espaço/item/uuid.ext", () => {
    expect(photoPath("s", "i", "jpg")).toMatch(/^s\/i\/[0-9a-f-]{36}\.jpg$/);
  });
});
