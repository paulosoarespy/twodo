"use client";

import { ChevronLeft, ChevronRight, Trash2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type ViewerPhoto = { id: string; url: string | null; alt: string; mine: boolean };

/**
 * Fotos em tela cheia. Deslizar troca de foto (rolagem com encaixe, nativa do navegador);
 * setas e Esc no teclado. As fotos da pessoa logada têm "Apagar foto".
 */
export function PhotoViewer({
  photos,
  start,
  onClose,
  onDelete,
}: {
  photos: ViewerPhoto[];
  start: number;
  onClose: () => void;
  onDelete?: (photo: ViewerPhoto) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const current = photos[Math.min(index, photos.length - 1)];

  useLayoutEffect(() => {
    const el = track.current;
    if (el && el.clientWidth) el.scrollLeft = start * el.clientWidth;
  }, [start]);

  function go(i: number) {
    const next = Math.max(0, Math.min(photos.length - 1, i));
    setIndex(next);
    const el = track.current;
    if (el && el.clientWidth) el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!current) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Fotos da visita" className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-3">
        <span className="text-meta">
          {index + 1} de {photos.length}
        </span>
        <button type="button" aria-label="Fechar" onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white/15">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none]"
      >
        {photos.map((p) => (
          <div key={p.id} className="flex w-full shrink-0 snap-center items-center justify-center">
            {p.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.url} alt={p.alt} className="max-h-full max-w-full object-contain" />
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <button type="button" aria-label="Foto anterior" disabled={index === 0} onClick={() => go(index - 1)} className="grid size-11 place-items-center rounded-full bg-white/15 disabled:opacity-30">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        {current.mine && onDelete ? (
          <button type="button" onClick={() => onDelete(current)} className="flex h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-body">
            <Trash2 className="size-4" aria-hidden="true" />
            Apagar foto
          </button>
        ) : (
          <span />
        )}
        <button type="button" aria-label="Próxima foto" disabled={index === photos.length - 1} onClick={() => go(index + 1)} className="grid size-11 place-items-center rounded-full bg-white/15 disabled:opacity-30">
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
