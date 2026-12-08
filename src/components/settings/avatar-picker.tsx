"use client";

import { useRef, useState, useTransition } from "react";
import { saveAvatar } from "@/actions/settings";
import { MemberAvatar } from "@/components/brand/member-avatar";
import { Button } from "@/components/ui/button";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { ownAvatarPath } from "@/lib/avatar-url";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Props = {
  userId: string;
  shape: AvatarShape;
  color: string;
  kind: "shape" | "photo";
  url: string | null;
  /** Foto da conta Google, sugerida como primeira opção. */
  googleUrl: string | null;
};

/** Reduz a imagem para 256 px (corte quadrado ao centro) em webp. */
async function toAvatarWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  canvas.getContext("2d")!.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    256,
    256,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/webp", 0.85),
  );
}

/** Forma (o personagem) ou foto: a do Google ou uma enviada. */
export function AvatarPicker({ userId, shape, color, kind: initialKind, url: initialUrl, googleUrl }: Props) {
  const [kind, setKind] = useState(initialKind);
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const save = (k: "shape" | "photo", u?: string | null) =>
    start(async () => {
      setError(undefined);
      const result = await saveAvatar(k, u);
      if (result.error) return setError(result.error);
      setKind(k);
      if (u) setUrl(u);
    });

  const upload = (file: File) =>
    start(async () => {
      setError(undefined);
      try {
        const blob = await toAvatarWebp(file);
        const supabase = createClient();
        const path = ownAvatarPath(userId);
        const { error: upError } = await supabase.storage
          .from("avatars")
          .upload(path, blob, { upsert: true, contentType: "image/webp" });
        if (upError) throw upError;
        const publicUrl = `${supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
        const result = await saveAvatar("photo", publicUrl);
        if (result.error) return setError(result.error);
        setKind("photo");
        setUrl(publicUrl);
      } catch {
        setError("Não foi possível enviar a foto. Tente outra imagem.");
      }
    });

  const tab = (active: boolean) =>
    cn(
      "flex h-9 flex-1 items-center justify-center rounded-full px-3 text-meta",
      active ? "bg-card text-foreground shadow-soft" : "text-muted-foreground",
    );

  return (
    <div className="flex flex-col items-center gap-4">
      <MemberAvatar shape={shape} color={color} photo={kind === "photo" ? url : null} size={96} title="Seu avatar" />
      <div role="group" aria-label="Tipo de avatar" className="flex w-full max-w-64 rounded-full bg-sunken p-1">
        <button type="button" className={tab(kind === "shape")} aria-pressed={kind === "shape"} disabled={pending} onClick={() => save("shape")}>
          Forma
        </button>
        <button
          type="button"
          className={tab(kind === "photo")}
          aria-pressed={kind === "photo"}
          disabled={pending || (!url && !googleUrl)}
          onClick={() => save("photo", url ?? googleUrl)}
        >
          Foto
        </button>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {googleUrl && url !== googleUrl && (
          <Button type="button" variant="outline" disabled={pending} onClick={() => save("photo", googleUrl)}>
            Usar a do Google
          </Button>
        )}
        <Button type="button" variant="outline" disabled={pending} onClick={() => fileRef.current?.click()}>
          Enviar outra
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <p role="alert" className="text-body text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
