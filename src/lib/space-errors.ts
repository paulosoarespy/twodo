const MESSAGES: Record<string, string> = {
  already_member: "Você já participa de um espaço",
  space_full: "Este espaço já está completo",
  invite_not_found: "Convite não encontrado",
};

/** Traduz os erros lançados por create_space / join_space. */
export function spaceErrorMessage(err: { message: string }): string {
  const key = Object.keys(MESSAGES).find((code) => err.message.includes(code));
  return key ? MESSAGES[key] : "Algo deu errado. Tente de novo.";
}
