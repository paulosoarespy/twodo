"use client";

import { useState } from "react";
import { addEntry, addEntryPhotos, saveEntryNote } from "@/actions/entries";
import { PhotoPicker, type PickedPhoto } from "@/components/entries/photo-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addDaysISO } from "@/lib/format";
import { kindLabels } from "@/lib/kind-labels";
import { PHOTOS_PER_PERSON, validatePhoto } from "@/lib/photos";
import { resizeImage } from "@/lib/resize-image";
import type { ItemKind } from "@/lib/revalidate";
import { cn } from "@/lib/utils";

type Props = {
  itemId: string;
  today: string;
  kind?: ItemKind;
  onDone?: (entryId: string) => void;
  /** Visita que já existe: só o comentário e as fotos de quem está logado. */
  entryId?: string;
  initialNote?: string | null;
  initialDish?: string | null;
  /** Fotos que a pessoa ainda pode pôr nesta visita. */
  photosLeft?: number;
};

/**
 * Cadastro da visita numa folha só: data (e "Teve algo ruim?" em restaurante), o seu
 * comentário e as suas fotos. Um botão cria a visita, salva o comentário e envia as fotos,
 * uma por vez. Foto que falha fica marcada e "Tentar de novo" reenvia só ela.
 */
export function EntryForm({
  itemId,
  today,
  kind = "restaurant",
  onDone,
  entryId,
  initialNote,
  initialDish,
  photosLeft = PHOTOS_PER_PERSON,
}: Props) {
  const labels = kindLabels(kind);
  const restaurant = kind === "restaurant";
  const existing = Boolean(entryId);
  const [date, setDate] = useState(today);
  const [negative, setNegative] = useState(false);
  const [note, setNote] = useState(initialNote ?? "");
  const [dish, setDish] = useState(initialDish ?? "");
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [createdId, setCreatedId] = useState<string | null>(entryId ?? null);
  const [noteSaved, setNoteSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ name: string; reason?: string }[]>([]);
  const [pending, setPending] = useState(false);
  const yesterday = addDaysISO(today, -1);

  const noteChanged = existing
    ? note.trim() !== (initialNote ?? "").trim() || dish.trim() !== (initialDish ?? "").trim()
    : Boolean(note.trim() || dish.trim());

  function mark(id: string, status: PickedPhoto["status"]) {
    setPhotos((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setFailed([]);
    if (!createdId && date > today) {
      setError("A data não pode ser no futuro");
      return;
    }
    setPending(true);
    try {
      let id = createdId;
      if (!id) {
        const r = await addEntry(itemId, date, negative);
        if (r.error || !r.id) {
          setError(r.error ?? "Não foi possível salvar a visita. Tente de novo.");
          return;
        }
        id = r.id;
        setCreatedId(id);
      }
      if (noteChanged && !noteSaved) {
        const r = await saveEntryNote(id, { note, dish: restaurant ? dish : "" });
        if (r.error) {
          setError(r.error);
          return;
        }
        setNoteSaved(true);
      }
      const lost: { name: string; reason?: string }[] = [];
      for (const p of photos.filter((x) => x.status !== "done")) {
        mark(p.id, "sending");
        let ok = false;
        let reason: string | undefined;
        try {
          const file = await resizeImage(p.file, 1600);
          if (validatePhoto(file)) {
            // Não reduziu (navegador sem suporte) e passou do limite: nem tenta subir.
            reason = "foto acima de 5 MB ou formato não aceito";
          } else {
            const fd = new FormData();
            fd.append("photos", file, file.name);
            const r = await addEntryPhotos(id, fd);
            ok = r.saved === 1;
            reason = r.reason;
          }
        } catch {
          ok = false;
        }
        mark(p.id, ok ? "done" : "failed");
        if (!ok) lost.push({ name: p.file.name, reason });
      }
      if (lost.length) {
        setFailed(lost);
        return;
      }
      onDone?.(id);
    } catch {
      setError("Sem conexão. Tente de novo.");
    } finally {
      setPending(false);
    }
  }

  const message =
    error ??
    (failed.length
      ? `Não deu para enviar: ${failed.map((f) => (f.reason ? `${f.name} (${f.reason})` : f.name)).join(", ")}. As outras fotos foram salvas.`
      : null);
  const label = pending
    ? "Salvando..."
    : failed.length || (createdId && !existing)
      ? "Tentar de novo"
      : existing
        ? "Salvar comentário"
        : labels.saveEntry;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5 rounded-card bg-card p-4 shadow-soft">
      {!existing && (
        <fieldset disabled={Boolean(createdId)} className="flex flex-col gap-3">
          <Label htmlFor="entry-date">{labels.dateLabel}</Label>
          <div className="flex items-center gap-2">
            <Input
              id="entry-date"
              type="date"
              value={date}
              max={today}
              required
              onChange={(e) => setDate(e.target.value)}
              className="flex-1"
            />
            {[
              { label: "Hoje", value: today },
              { label: "Ontem", value: yesterday },
            ].map((d) => (
              <Button
                key={d.label}
                type="button"
                size="sm"
                variant={date === d.value ? "soft" : "outline"}
                aria-pressed={date === d.value}
                onClick={() => setDate(d.value)}
              >
                {d.label}
              </Button>
            ))}
          </div>
          {restaurant && (
            <div className="flex items-center gap-2">
              <input
                id="entry-negative"
                type="checkbox"
                checked={negative}
                onChange={(e) => setNegative(e.target.checked)}
                className="size-4 accent-primary"
              />
              <Label htmlFor="entry-negative">Teve algo ruim?</Label>
            </div>
          )}
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-3">
        <legend className={cn("text-body-strong", !existing && "mb-3")}>Seu comentário</legend>
        {restaurant && (
          <>
            <Label htmlFor="entry-dish">Prato</Label>
            <Input
              id="entry-dish"
              maxLength={120}
              value={dish}
              onChange={(e) => {
                setDish(e.target.value);
                setNoteSaved(false);
              }}
            />
          </>
        )}
        <Label htmlFor="entry-note">Comentário</Label>
        <Textarea
          id="entry-note"
          maxLength={1000}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setNoteSaved(false);
          }}
        />
      </fieldset>

      <PhotoPicker photos={photos} onChange={setPhotos} max={photosLeft} disabled={pending} />

      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {label}
      </Button>
    </form>
  );
}
