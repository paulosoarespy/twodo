"use client";

import Link from "next/link";
import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { formatInviteCode } from "@/lib/invite-code";
import { DoorScene } from "./door-scene";

/** Tela de convidar: "Chame seu par" e, depois de mandar, "Agora é com seu par". */
export function InviteFlow({ url, code, me }: { url: string; code: string; me: { shape: AvatarShape; color: string } }) {
  const [sent, setSent] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  async function copy(text: string, msg: string) {
    await navigator.clipboard?.writeText(text);
    setToast(msg);
    setSent(true);
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "TwoDo", text: "Entre no nosso TwoDo", url });
        setSent(true);
        return;
      } catch {
        // cancelado: cai na cópia
      }
    }
    await copy(url, "Link copiado");
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col items-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+32px)] text-center">
      {toast && (
        <p role="status" className="glass fixed top-[calc(env(safe-area-inset-top)+12px)] z-20 rounded-full px-4 py-2 text-body-strong shadow-soft">
          {toast}
        </p>
      )}
      <DoorScene variant="waiting" me={me} size={260} />
      {!sent ? (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="text-title-1">Chame seu par</h1>
            <p className="text-body text-muted-foreground">O TwoDo é feito a dois. Mande o link e montem a lista juntos.</p>
          </div>
          <div className="flex w-full flex-col gap-3">
            <Button onClick={share}>Enviar link</Button>
            <Button variant="soft" onClick={() => copy(code, "Código copiado")}>
              Copiar código
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="text-title-1">Agora é com seu par</h1>
            <p className="text-body text-muted-foreground">Se preferir, é só digitar este código na tela de entrada.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-card py-2 pr-2 pl-6 shadow-soft">
            <span className="text-title-2 tracking-[0.1em]">{formatInviteCode(code)}</span>
            <Button variant="secondary" size="icon-sm" aria-label="Copiar código" onClick={() => copy(code, "Código copiado")}>
              <Copy aria-hidden="true" />
            </Button>
          </div>
          <p className="text-body text-muted-foreground">Esperando seu par entrar…</p>
          <div className="flex w-full flex-col gap-3">
            <Button variant="secondary" onClick={share}>
              Compartilhar de novo
            </Button>
            <Link href="/" className="h-11 content-center text-body-strong text-primary-strong">
              Fazer isso depois
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
