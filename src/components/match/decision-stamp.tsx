import { cn } from "@/lib/utils";
import type { Decision } from "./use-swipe";

/** Selo "QUERO" ou "PASSO" que aparece no card durante o arraste. */
export function DecisionStamp({ type, className }: { type: Decision; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "rounded-full border-2 bg-card/80 px-4 py-1 text-body-strong tracking-[0.08em]",
        type === "like" ? "border-primary-strong text-primary-strong" : "border-muted-foreground text-muted-foreground",
        className,
      )}
    >
      {type === "like" ? "QUERO" : "PASSO"}
    </span>
  );
}
