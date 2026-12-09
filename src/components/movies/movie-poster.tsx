import Image from "next/image";
import { remoteImageProps } from "@/lib/tmdb-image";
import { Film } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pôster 2:3 do TMDB ou placeholder neutro. */
export function MoviePoster({ src, className, sizes = "50vw" }: { src: string | null; className?: string; sizes?: string }) {
  return (
    <div className={cn("relative aspect-[2/3] shrink-0 overflow-hidden rounded-lg bg-neutro-100", className)}>
      {src ? (
        <Image src={src} {...remoteImageProps(src)} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <div data-testid="poster-placeholder" aria-hidden="true" className="flex size-full items-center justify-center text-neutro-600">
          <Film className="size-1/3" />
        </div>
      )}
    </div>
  );
}
