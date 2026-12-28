"use client";

import { useUpdateAvailable } from "@/lib/app-update";
import { UpdateButton } from "./update-button";

/** Aviso da Home. Só aparece quando há versão nova. */
export function UpdateBanner({ className }: { className?: string }) {
  const available = useUpdateAvailable();
  return (
    <div role="status" className={className}>
      {available && (
        <div className="glass flex items-center justify-between gap-3 rounded-card py-3 pr-3 pl-4">
          <p className="text-body font-semibold">Tem versão nova do app</p>
          <UpdateButton />
        </div>
      )}
    </div>
  );
}
