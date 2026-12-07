export const MAX_TAGS = 8;
export const MAX_TAG_LENGTH = 24;

/** Minúsculas, sem espaços nas pontas, 1–24 caracteres, sem repetir, até 8. */
export function normalizeTags(input: string[]): string[] {
  const out: string[] = [];
  for (const raw of input) {
    const tag = raw.trim().toLocaleLowerCase("pt-BR");
    if (!tag || tag.length > MAX_TAG_LENGTH || out.includes(tag)) continue;
    out.push(tag);
    if (out.length === MAX_TAGS) break;
  }
  return out;
}

/** Categoria do item primeiro, depois as tags já usadas no espaço; sem as que o item tem. */
export function suggestTags(spaceTags: string[], category: string | null, current: string[]): string[] {
  return normalizeTags([...(category ? [category] : []), ...spaceTags].filter(Boolean)).filter(
    (t) => !current.includes(t),
  );
}
