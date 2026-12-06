import { UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

/** Imagem neutra para lugares sem foto (ex.: vindos do Geoapify). */
export function PlacePlaceholder({ className }: { className?: string }) {
  return (
    <div
      data-testid="place-placeholder"
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground", className)}
    >
      <UtensilsCrossed className="size-1/3" />
    </div>
  );
}
