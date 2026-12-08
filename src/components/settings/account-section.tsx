"use client";

import { LogOut, Trash2 } from "lucide-react";
import { signOut } from "@/actions/auth";
import { deleteAccount } from "@/actions/settings";
import { ListGroup, ListRow } from "@/components/kit/list-group";
import { ConfirmAction } from "./confirm-action";

/** Seção "Conta": e-mail, sair da conta e apagar a conta. */
export function AccountSection({ email }: { email: string | null }) {
  return (
    <ListGroup label="Conta">
      {email && <ListRow title="E-mail" value={email} />}
      <li>
        <form action={signOut}>
          <button type="submit" className="ml-4 flex min-h-[52px] w-[calc(100%-1rem)] items-center gap-3 pr-4 text-body">
            <LogOut className="size-5" aria-hidden="true" />
            Sair da conta
          </button>
        </form>
      </li>
      <li>
        <ConfirmAction
          label="Apagar conta"
          trigger={
            <span className="ml-4 flex min-h-[52px] items-center gap-3 pr-4 text-body text-destructive">
              <Trash2 className="size-5" aria-hidden="true" />
              Apagar conta
            </span>
          }
          title="Apagar sua conta?"
          description="O que você criou continua no espaço como ex-membro, e o espaço passa para o seu par. Sua foto e seu perfil são apagados. Não dá para desfazer."
          confirmLabel="Apagar conta"
          typeToConfirm="apagar"
          onConfirm={(typed) => deleteAccount(typed)}
        />
      </li>
    </ListGroup>
  );
}
