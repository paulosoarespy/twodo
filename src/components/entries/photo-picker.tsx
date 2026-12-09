"use client";

import { Check, ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { PHOTOS_PER_PERSON } from "@/lib/photos";
import { cn } from "@/lib/utils";

export type PickedPhoto = { id: string; file: File; preview: string; status?: "sending" | "done" | "failed" };

const previewUrl = (file: File) => (typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "");
const revoke = (url: string) => {
  if (url && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
};

/** Escolha de várias fotos com miniaturas, "x" para tirar antes de salvar e o contador "3 de 10". */
export function PhotoPicker({
  photos,
  onChange,
  max = PHOTOS_PER_PERSON,
  disabled = false,
}: {
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  max?: number;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dropped, setDropped] = useState(0);

  function add(list: FileList | null) {
    const files = Array.from(list ?? []);
    const take = files.slice(0, Math.max(0, max - photos.length));
    setDropped(files.length - take.length);
    onChange([...photos, ...take.map((file) => ({ id: crypto.randomUUID(), file, preview: previewUrl(file) }))]);
    if (input.current) input.current.value = "";
  }

  function remove(photo: PickedPhoto) {
    revoke(photo.preview);
    setDropped(0);
    onChange(photos.filter((p) => p.id !== photo.id));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-body-strong">Fotos</span>
        <span className="text-meta text-muted-foreground">
          {photos.length} de {max}
        </span>
      </div>
      {photos.length > 0 && (
        <ul className="grid grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-md bg-sunken">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview || undefined} alt={`Foto ${i + 1}`} className="size-full object-cover" />
              {p.status && p.status !== "done" && (
                <span
                  className={cn(
                    "absolute inset-x-0 bottom-0 py-0.5 text-center text-[11px] text-white",
                    p.status === "failed" ? "bg-destructive" : "bg-black/60",
                  )}
                >
                  {p.status === "failed" ? "Falhou" : "Enviando..."}
                </span>
              )}
              {p.status === "done" ? (
                <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/60 text-white">
                  <Check className="size-4" aria-label="Enviada" />
                </span>
              ) : (
                !disabled && (
                  <button
                    type="button"
                    aria-label={`Tirar foto ${i + 1}`}
                    onClick={() => remove(p)}
                    className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/60 text-white"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      )}
      {photos.length < max && (
        <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer gap-2", disabled && "opacity-50")}>
          <ImagePlus className="size-4" aria-hidden="true" />
          Adicionar fotos
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            disabled={disabled}
            className="sr-only"
            onChange={(e) => add(e.target.files)}
          />
        </label>
      )}
      {dropped > 0 && (
        <p role="status" className="text-meta text-muted-foreground">
          Até {max} fotos por pessoa. {dropped} {dropped === 1 ? "ficou" : "ficaram"} de fora.
        </p>
      )}
    </div>
  );
}
