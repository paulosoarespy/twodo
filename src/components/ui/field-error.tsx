/** Mensagem de erro de um campo, ligada ao input por `aria-describedby={fieldErrorId(id)}`. */
export function fieldErrorId(inputId: string): string {
  return `${inputId}-erro`;
}

export function FieldError({ inputId, message }: { inputId: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={fieldErrorId(inputId)} className="text-sm text-destructive">
      {message}
    </p>
  );
}

/** Props de acessibilidade do input conforme o erro do campo. */
export function fieldErrorProps(inputId: string, message?: string | null) {
  return message ? { "aria-invalid": true as const, "aria-describedby": fieldErrorId(inputId) } : {};
}
