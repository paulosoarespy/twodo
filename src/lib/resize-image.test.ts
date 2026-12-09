import { afterEach, describe, expect, it, vi } from "vitest";
import { resizeImage } from "./resize-image";

const file = new File([new Uint8Array(10)], "foto.jpg", { type: "image/jpeg" });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("resizeImage", () => {
  it("Safari que recusa as opções do createImageBitmap: tenta de novo sem opções", async () => {
    const bitmap = { width: 4000, height: 3000, close: vi.fn() };
    const create = vi.fn().mockRejectedValueOnce(new TypeError("options")).mockResolvedValueOnce(bitmap);
    vi.stubGlobal("createImageBitmap", create);
    await resizeImage(file, 1600);
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[1]).toEqual([file]);
  });
});
