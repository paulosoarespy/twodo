/** Visita com os comentários e as fotos embutidos: uma consulta só. Sem dependência de servidor (usado nos testes de integração). */
export const ENTRY_COLUMNS =
  "id, date, created_at, author_id, negative, entry_notes(id, author_id, note, dish, created_at), entry_photos(id, author_id, path, created_at)";

/** Fotos das visitas de um item (`.eq(ITEM_PHOTOS_FILTER, itemId)`), para apagar do Storage junto com o item. */
export const ITEM_PHOTOS_SELECT = "path, entries!inner(item_id)";
export const ITEM_PHOTOS_FILTER = "entries.item_id";
