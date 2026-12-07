"use client";

import { X } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setTags } from "@/actions/tags";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MAX_TAGS, MAX_TAG_LENGTH, normalizeTags } from "@/lib/tags";

type Props = { itemId: string; tags: string[]; suggestions: string[] };

export function TagEditor({ itemId, tags, suggestions }: Props) {
  const [current, setCurrent] = useOptimistic(tags);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  function save(next: string[]) {
    const normalized = normalizeTags(next);
    start(async () => {
      setCurrent(normalized);
      const r = await setTags(itemId, normalized);
      setError(r.error ?? null);
    });
  }

  const full = current.length >= MAX_TAGS;
  const available = suggestions.filter((s) => !current.includes(s)).slice(0, 6);

  return (
    <div className="flex flex-col gap-2">
      {current.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {current.map((t) => (
            <li key={t}>
              <Badge variant="secondary" className="gap-1">
                {t}
                <button
                  type="button"
                  aria-label={`Remover tag ${t}`}
                  onClick={() => save(current.filter((x) => x !== t))}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            save([...current, text]);
            setText("");
          }}
        >
          <Input
            aria-label="Nova tag"
            placeholder="Adicionar tag"
            value={text}
            maxLength={MAX_TAG_LENGTH}
            onChange={(e) => setText(e.target.value)}
          />
        </form>
      )}
      {!full && available.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {available.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => save([...current, s])}
              className="rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
