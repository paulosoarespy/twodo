"use client";

import { useState, useTransition } from "react";
import { addMovie } from "@/actions/movies";
import { Button } from "@/components/ui/button";

export function AddRecommendation({ tmdbId }: { tmdbId: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-auto flex flex-col gap-1 pt-2">
      <Button
        size="sm"
        className="self-start"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await addMovie(tmdbId, "want");
            if (r?.error) setError(r.error);
          })
        }
      >
        Quero assistir
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
