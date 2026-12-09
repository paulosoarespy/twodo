import Image from "next/image";
import { remoteImageProps } from "@/lib/tmdb-image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Topo do detalhe: arte de ponta a ponta (480) que se dissolve no fundo creme,
 * voltar e menu de vidro por cima, título, meta, chips e ações.
 */
export function DetailHero({
  imageUrl,
  fallback,
  backHref,
  title,
  meta,
  chips,
  actions,
  menu,
}: {
  imageUrl: string | null;
  /** Fundo quando não há arte. */
  fallback?: ReactNode;
  backHref: string;
  title: string;
  meta?: ReactNode;
  chips: ReactNode;
  actions: ReactNode;
  menu?: ReactNode;
}) {
  return (
    <header className="flex flex-col">
      <div className="relative h-[480px] overflow-hidden bg-sunken">
        {imageUrl ? <Image src={imageUrl} {...remoteImageProps(imageUrl, 448)} alt="" fill priority sizes="(max-width: 448px) 100vw, 448px" className="object-cover" /> : fallback}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-page to-transparent" />
        <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] flex items-center justify-between">
          <Link href={backHref} aria-label="Voltar" className="glass flex size-11 items-center justify-center rounded-full">
            <ChevronLeft className="size-6" aria-hidden="true" />
          </Link>
          {menu && <div className="flex items-center gap-2">{menu}</div>}
        </div>
      </div>
      <div className="relative -mt-16 flex flex-col gap-3 px-5">
        {chips && <div className="flex flex-wrap gap-2">{chips}</div>}
        <h1 className="text-title-1">{title}</h1>
        {meta && <div className="text-meta text-muted-foreground">{meta}</div>}
        {actions && <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>}
      </div>
    </header>
  );
}

/** Círculo de vidro para os botões do menu sobre a arte. */
export function GlassSlot({ children }: { children: ReactNode }) {
  return <span className="glass flex size-11 items-center justify-center rounded-full">{children}</span>;
}
