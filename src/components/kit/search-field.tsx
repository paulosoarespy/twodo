"use client";

import { Search, X } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Campo de busca v2: pílula de vidro com lupa e, quando há texto, um "x" que limpa
 * de uma vez e devolve o foco ao campo (o teclado continua aberto no celular).
 * Esconde o "x" nativo do Safari para não aparecerem dois.
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  autoFocus,
  onFocus,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  autoFocus?: boolean;
  onFocus?: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    // <label> em volta: tocar na lupa ou na borda da pílula também abre o teclado.
    <label className={cn("glass flex h-12 items-center gap-2 rounded-full pl-4 text-muted-foreground", className)}>
      <Search className="size-5 shrink-0" aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        enterKeyHint="search"
        autoFocus={autoFocus}
        className="min-w-0 flex-1 bg-transparent text-[17px] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Limpar busca"
          // Não deixa o toque tirar o foco do campo (o teclado fecharia no celular).
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
          className="flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <span className="flex size-5 items-center justify-center rounded-full bg-muted-foreground/60 text-white">
            <X className="size-3.5" strokeWidth={3} aria-hidden="true" />
          </span>
        </button>
      ) : (
        <span className="w-4 shrink-0" aria-hidden="true" />
      )}
    </label>
  );
}
