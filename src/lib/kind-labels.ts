import type { ItemKind } from "./revalidate";

export type KindLabels = {
  entry: string;
  addEntry: string;
  saveEntry: string;
  deleteEntry: string;
  confirmDelete: string;
  empty: string;
  dateLabel: string;
  datePrefix: string;
  photoAlt: string;
  duplicate: string;
};

const LABELS: Record<ItemKind, KindLabels> = {
  restaurant: {
    entry: "visita",
    addEntry: "Registrar visita",
    saveEntry: "Salvar visita",
    deleteEntry: "Apagar visita",
    confirmDelete: "Apagar esta visita?",
    empty: "Nenhuma visita ainda",
    dateLabel: "Data",
    datePrefix: "",
    photoAlt: "Foto da visita",
    duplicate: "Esse restaurante já está na lista",
  },
  movie: {
    entry: "sessão",
    addEntry: "Marcar como assistido",
    saveEntry: "Marcar como assistido",
    deleteEntry: "Apagar sessão",
    confirmDelete: "Apagar esta sessão?",
    empty: "Ainda não assistiram",
    dateLabel: "Quando vocês assistiram?",
    datePrefix: "Assistido em ",
    photoAlt: "Foto da sessão",
    duplicate: "Esse filme já está na lista",
  },
  experience: {
    entry: "vez",
    addEntry: "Marcar como feito",
    saveEntry: "Marcar como feito",
    deleteEntry: "Apagar registro",
    confirmDelete: "Apagar este registro?",
    empty: "Ainda não fizeram",
    dateLabel: "Quando vocês fizeram?",
    datePrefix: "Feito em ",
    photoAlt: "Foto da experiência",
    duplicate: "Essa experiência já está na lista",
  },
};

/** Textos que mudam conforme o tipo do item. Tipo desconhecido cai em restaurante. */
export function kindLabels(kind: string | null | undefined): KindLabels {
  return LABELS[(kind as ItemKind) in LABELS ? (kind as ItemKind) : "restaurant"];
}
