"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toggleFavorite } from "@/actions/items";
import { cn } from "@/lib/utils";

export function FavoriteButton({ itemId, favorite }: { itemId: string; favorite: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(favorite);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={optimistic ? "Tirar dos favoritos" : "Favoritar"}
      aria-pressed={optimistic}
      onClick={() =>
        start(async () => {
          setOptimistic(!optimistic);
          await toggleFavorite(itemId);
        })
      }
      className="p-2"
    >
      <Heart className={cn("size-5", optimistic ? "fill-primary text-primary" : "text-muted-foreground")} />
    </button>
  );
}
