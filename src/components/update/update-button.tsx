"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Recarrega o app: as páginas vêm da rede primeiro, então já abre na versão nova. */
export function UpdateButton() {
  const [updating, setUpdating] = useState(false);
  return (
    <Button
      size="sm"
      disabled={updating}
      onClick={() => {
        setUpdating(true);
        window.location.reload();
      }}
    >
      {updating ? "Atualizando…" : "Atualizar"}
    </Button>
  );
}
