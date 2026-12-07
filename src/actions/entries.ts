"use server";

import { revalidateKind } from "@/lib/revalidate";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { PHOTO_BUCKET } from "@/lib/items";
import { photoExt, photoPath, validatePhoto } from "@/lib/photos";
import { entrySchema } from "@/lib/validation";

export type EntryFormState = { error?: string; ok?: boolean };

export async function addEntry(
  itemId: string,
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  // Tolerância de 1 dia para fusos diferentes do de São Paulo.
  const tomorrow = todayISO(new Date(Date.now() + 24 * 3600 * 1000));
  const parsed = entrySchema(tomorrow).safeParse({
    date: formData.get("date") ?? "",
    dish: formData.get("dish") ?? "",
    note: formData.get("note") ?? "",
    negative: formData.get("negative") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const photo = formData.get("photo");
  const file = photo instanceof File && photo.size > 0 ? photo : null;
  const photoError = validatePhoto(file);
  if (photoError) return { error: photoError };

  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("id, space_id, kind")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) return { error: "Item não encontrado." };

  let path: string | null = null;
  if (file) {
    path = photoPath(item.space_id, item.id, photoExt(file.type));
    const { error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, file, { contentType: file.type });
    if (error) return { error: "Não foi possível enviar a foto. Tente de novo." };
  }

  const { error } = await supabase.from("entries").insert({
    item_id: item.id,
    space_id: item.space_id,
    ...parsed.data,
    photo_path: path,
  });
  if (error) {
    if (path) await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return { error: "Não foi possível salvar a visita. Tente de novo." };
  }

  revalidateKind(item.kind);
  return { ok: true };
}

export async function deleteEntry(entryId: string): Promise<EntryFormState> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .select("photo_path, item_id");
  if (error || !data?.length) return { error: "Não foi possível apagar a visita." };
  const path = data[0].photo_path;
  if (path) await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  const { data: item } = await supabase.from("items").select("kind").eq("id", data[0].item_id).maybeSingle();
  revalidateKind(item?.kind);
  return {};
}
