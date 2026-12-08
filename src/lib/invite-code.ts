/** Código digitado → formato do banco: só letras e números, em maiúsculas. */
export function normalizeInviteCode(input: string): string {
  return input.replace(/[^0-9a-z]/gi, "").toUpperCase();
}

/** "K7PM2Q" → "K7P · M2Q" (3 + 3, mais fácil de ditar). */
export function formatInviteCode(code: string): string {
  const c = normalizeInviteCode(code);
  return c.length === 6 ? `${c.slice(0, 3)} · ${c.slice(3)}` : c;
}
