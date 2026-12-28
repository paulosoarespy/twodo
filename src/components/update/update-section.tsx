"use client";

import { ListGroup, ListRow } from "@/components/kit/list-group";
import { useUpdateAvailable } from "@/lib/app-update";
import { UpdateButton } from "./update-button";

/** Seção "Aplicativo" dos Ajustes: botão de atualizar, ou o aviso de que está em dia. */
export function UpdateSection() {
  const available = useUpdateAvailable();
  return (
    <ListGroup label="Aplicativo">
      {available ? (
        <ListRow title="Tem versão nova" trailing={<UpdateButton />} />
      ) : (
        <ListRow title="Versão" value="Atualizada" />
      )}
    </ListGroup>
  );
}
