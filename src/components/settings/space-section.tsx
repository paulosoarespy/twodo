"use client";

import { LogOut, UserPlus } from "lucide-react";
import { leaveSpace, removePartner } from "@/actions/settings";
import { MemberAvatar } from "@/components/brand/member-avatar";
import { ListGroup, ListRow } from "@/components/kit/list-group";
import { memberColor, type Member } from "@/lib/members";
import { ConfirmAction } from "./confirm-action";

const photoOf = (m: Member) => (m.avatar_kind === "photo" ? m.avatar_url : null);

/** Seção "Espaço": membros, convite, sair e (só a dona) remover o par. */
export function SpaceSection({ members, viewerId, ownerId }: { members: Member[]; viewerId: string; ownerId: string }) {
  const partner = members.find((m) => m.id !== viewerId);
  const isOwner = viewerId === ownerId;

  return (
    <ListGroup label="Espaço">
      {members.map((m) => (
        <ListRow
          key={m.id}
          title={m.id === viewerId ? `${m.display_name ?? "Você"} (você)` : (m.display_name ?? "Seu par")}
          value={m.id === ownerId ? "dona" : undefined}
          trailing={<MemberAvatar shape={m.shape} color={memberColor(m)} photo={photoOf(m)} size={28} />}
        />
      ))}
      {!partner && <ListRow href="/convidar" title="Chamar seu par" icon={UserPlus} />}
      {partner && isOwner && (
        <li>
          <ConfirmAction
            label={`Remover ${partner.display_name ?? "seu par"}`}
            trigger={<span className="ml-4 flex min-h-[52px] items-center pr-4 text-body text-destructive">Remover {partner.display_name ?? "seu par"}</span>}
            title="Remover seu par do espaço?"
            description="Tudo continua aqui, e o que ele criou aparece como ex-membro. Ele leva uma cópia só do que criou para um espaço novo dele. Não dá para desfazer."
            confirmLabel="Remover"
            onConfirm={() => removePartner(partner.id)}
          />
        </li>
      )}
      {partner && (
        <li>
          <ConfirmAction
            label="Sair do espaço"
            trigger={
              <span className="ml-4 flex min-h-[52px] items-center gap-3 pr-4 text-body text-destructive">
                <LogOut className="size-5" aria-hidden="true" />
                Sair do espaço
              </span>
            }
            title="Sair do espaço?"
            description="O espaço continua com tudo, e o que você criou aparece lá como ex-membro. Você leva uma cópia só do que criou (itens, visitas, notas e viagens) para um espaço novo seu. Não dá para desfazer."
            confirmLabel="Sair"
            onConfirm={() => leaveSpace()}
          />
        </li>
      )}
    </ListGroup>
  );
}
