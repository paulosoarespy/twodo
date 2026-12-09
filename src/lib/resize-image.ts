import { fitWithin } from "./photos";

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

type Decoded = { image: CanvasImageSource; width: number; height: number; close: () => void };

/**
 * Abre a foto para desenhar no canvas, respeitando a rotação do EXIF. Safari antigo recusa as
 * opções do `createImageBitmap`; aí tenta sem opções e, por fim, com um `<img>`.
 */
async function decode(file: File): Promise<Decoded | null> {
  const fromBitmap = (b: ImageBitmap): Decoded => ({ image: b, width: b.width, height: b.height, close: () => b.close() });
  try {
    return fromBitmap(await createImageBitmap(file, { imageOrientation: "from-image" }));
  } catch {
    // segue para as próximas tentativas
  }
  try {
    return fromBitmap(await createImageBitmap(file));
  } catch {
    // segue para o <img>
  }
  if (typeof Image !== "function" || typeof URL.createObjectURL !== "function") return null;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

/**
 * Reduz a foto para no máximo `max` px no lado maior, em WebP (JPEG onde o navegador
 * não gera WebP, como o Safari). Sem suporte ou com erro, devolve o arquivo original.
 */
export async function resizeImage(file: File, max = 1600): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file;
  const source = await decode(file);
  if (!source) return file;
  const { width, height } = fitWithin(source.width, source.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    source.close();
    return file;
  }
  ctx.drawImage(source.image, 0, 0, width, height);
  source.close();
  const webp = await toBlob(canvas, "image/webp", 0.82);
  const out = webp?.type === "image/webp" ? webp : await toBlob(canvas, "image/jpeg", 0.85);
  if (!out) return file;
  const ext = out.type === "image/webp" ? "webp" : "jpg";
  const base = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([out], `${base}.${ext}`, { type: out.type });
}
