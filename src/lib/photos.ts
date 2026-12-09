export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"] as const;
export const PHOTO_ERROR = "Foto até 5 MB (JPG, PNG, WEBP ou HEIC)";

/** `null` se a foto serve (ou se não há foto); senão a mensagem de erro. */
export function validatePhoto(file: File | null | undefined): string | null {
  if (!file || file.size === 0) return null;
  if (file.size > PHOTO_MAX_BYTES) return PHOTO_ERROR;
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return PHOTO_ERROR;
  return null;
}

export function photoExt(type: string): string {
  return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" }[type] ?? "jpg";
}

/** Caminho da foto no bucket: `<espaço>/<item>/<visita>/<uuid>.<ext>`. */
export function photoPath(spaceId: string, itemId: string, entryId: string, ext: string): string {
  return `${spaceId}/${itemId}/${entryId}/${crypto.randomUUID()}.${ext}`;
}

/** Tamanho que cabe em `max` no lado maior, sem aumentar foto pequena. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Até 10 fotos por pessoa por visita (o banco também confere). */
export const PHOTOS_PER_PERSON = 10;
