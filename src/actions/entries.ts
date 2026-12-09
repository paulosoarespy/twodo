"use server";

import { redirect } from "next/navigation";
import { kindPath, revalidateKind } from "@/lib/revalidate";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { PHOTO_BUCKET } from "@/lib/items";
import { photoExt, photoPath, validatePhoto } from "@/lib/photos";
import { entryNoteSchema, visitSchema } from "@/lib/validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GONE = "Essa visita não existe mais.";
const INVALID_PHOTO = "foto acima de 5 MB ou formato não aceito";
const TOO_MANY_PHOTOS = "limite de 10 fotos por pessoa";
const PARTNER_CONTENT =
  "Essa visita tem comentário ou foto da outra pessoa. Ela precisa apagar o que colocou antes.";

type Kind = { kind: string } | { kind: string }[] | null;
const kindOf = (item: Kind) => (Array.isArray(item) ? item[0]?.kind : item?.kind);

/** Registra a visita (data e ponto negativo) e devolve o id. Comentário e fotos vêm depois. */
export async function addEntry(itemId: string, date: string, negative: boolean): Promise<{ id?: string; error?: string }> {
  // Tolerância de 1 dia para fusos diferentes do de São Paulo.
  const tomorrow = todayISO(new Date(Date.now() + 24 * 3600 * 1000));
  const parsed = visitSchema(tomorrow).safeParse({ date, negative });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!UUID.test(itemId)) return { error: "Item não encontrado." };

  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("id, space_id, kind").eq("id", itemId).maybeSingle();
  if (!item) return { error: "Item não encontrado." };

  const { data, error } = await supabase
    .from("entries")
    .insert({ item_id: item.id, space_id: item.space_id, date: parsed.data.date, negative: parsed.data.negative })
    .select("id")
    .single();
  if (error || !data) return { error: "Não foi possível salvar a visita. Tente de novo." };
  revalidateKind(item.kind);
  return { id: data.id };
}

/** Cria, edita ou (vazio) apaga o comentário da pessoa logada na visita. */
export async function saveEntryNote(entryId: string, input: { note?: string; dish?: string }): Promise<{ error?: string }> {
  const parsed = entryNoteSchema.safeParse(input ?? {});
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!UUID.test(entryId)) return { error: GONE };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_entry_note", {
    p_entry_id: entryId,
    p_note: parsed.data.note,
    p_dish: parsed.data.dish,
  });
  if (error) return { error: error.message.includes("entry_not_found") ? GONE : "Não foi possível salvar o comentário. Tente de novo." };
  const { data: entry } = await supabase.from("entries").select("item:items(kind)").eq("id", entryId).maybeSingle();
  revalidateKind(kindOf(entry?.item as Kind));
  return {};
}

/**
 * Envia as fotos (campo `photos`) da pessoa logada para a visita, uma a uma.
 * Uma que falha vai para `failed` pelo nome do arquivo, sem desfazer as outras.
 */
export async function addEntryPhotos(
  entryId: string,
  formData: FormData,
): Promise<{ saved: number; failed: string[]; reason?: string; error?: string }> {
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!UUID.test(entryId)) return { saved: 0, failed: files.map((f) => f.name), error: GONE };

  const supabase = await createClient();
  const { data: entry } = await supabase
    .from("entries")
    .select("id, item_id, space_id, item:items(kind)")
    .eq("id", entryId)
    .maybeSingle();
  if (!entry) return { saved: 0, failed: files.map((f) => f.name), error: GONE };

  let saved = 0;
  const failed: string[] = [];
  let reason: string | undefined;
  for (const file of files) {
    if (validatePhoto(file)) {
      failed.push(file.name);
      reason ??= INVALID_PHOTO;
      continue;
    }
    const path = photoPath(entry.space_id, entry.item_id, entry.id, photoExt(file.type));
    const { error: upError } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type });
    if (upError) {
      failed.push(file.name);
      continue;
    }
    const { error } = await supabase.from("entry_photos").insert({ entry_id: entry.id, space_id: entry.space_id, path });
    if (error) {
      await supabase.storage.from(PHOTO_BUCKET).remove([path]);
      failed.push(file.name);
      if (error.message.includes("too_many_photos")) reason ??= TOO_MANY_PHOTOS;
      continue;
    }
    saved++;
  }
  if (saved > 0) revalidateKind(kindOf(entry.item as Kind));
  return reason ? { saved, failed, reason } : { saved, failed };
}

/** Apaga uma foto da pessoa logada (a RLS só deixa apagar as próprias). */
export async function deleteEntryPhoto(photoId: string): Promise<{ error?: string }> {
  if (!UUID.test(photoId)) return { error: "Foto não encontrada." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("entry_photos").delete().eq("id", photoId).select("path, entry_id");
  if (error || !data?.length) return { error: "Não foi possível apagar a foto." };
  await supabase.storage.from(PHOTO_BUCKET).remove(data.map((p) => p.path));
  const { data: entry } = await supabase.from("entries").select("item:items(kind)").eq("id", data[0].entry_id).maybeSingle();
  revalidateKind(kindOf(entry?.item as Kind));
  return {};
}

/**
 * Apaga a visita (só quem registrou) e as fotos dela no Storage, e volta para o item
 * (sem renderizar de novo a tela da visita que já não existe).
 * Com comentário ou foto da outra pessoa, o banco recusa.
 */
export async function deleteEntry(entryId: string): Promise<{ error?: string }> {
  if (!UUID.test(entryId)) return { error: GONE };
  const supabase = await createClient();
  const [{ data: entry }, { data: photos }] = await Promise.all([
    supabase.from("entries").select("id, item_id, item:items(kind)").eq("id", entryId).maybeSingle(),
    supabase.from("entry_photos").select("path").eq("entry_id", entryId),
  ]);
  if (!entry) return { error: GONE };

  const { data, error } = await supabase.from("entries").delete().eq("id", entryId).select("id");
  if (error) return { error: "Não foi possível apagar a visita." };
  if (!data?.length) {
    const { data: partner } = await supabase.rpc("entry_has_partner_content", { p_entry_id: entryId });
    return { error: partner ? PARTNER_CONTENT : "Só quem registrou a visita pode apagar." };
  }
  const paths = (photos ?? []).map((p) => p.path);
  if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
  const kind = kindOf(entry.item as Kind);
  revalidateKind(kind);
  redirect(`${kindPath(kind)}/${entry.item_id}`);
}
