import Image from "next/image";
import { remoteImageProps } from "@/lib/tmdb-image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Card largo 220 de altura: foto com véu e texto branco embaixo. */
export function WideCard({
  href,
  title,
  meta,
  imageUrl,
  fallback,
  className,
}: {
  href: string;
  title: string;
  meta?: string | null;
  imageUrl: string | null;
  /** Fundo quando não há foto. */
  fallback?: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("relative mx-5 flex h-[220px] flex-col justify-end overflow-hidden rounded-card bg-sunken shadow-soft", className)}>
      {imageUrl ? <Image src={imageUrl} {...remoteImageProps(imageUrl, 448)} alt="" fill sizes="(max-width: 448px) 100vw, 448px" className="object-cover" /> : fallback}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="relative p-4 text-white">
        <p className="text-title-3 line-clamp-2">{title}</p>
        {meta && <p className="text-meta text-white/80">{meta}</p>}
      </div>
    </Link>
  );
}
