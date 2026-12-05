"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function InviteCard({ url, code }: { url: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const text = `Entre no nosso TwoDo: ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "TwoDo", text, url });
        return;
      } catch {
        // cancelado: cai na cópia
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Convide a outra pessoa</CardTitle>
        <CardDescription>
          Mande o link ou o código <strong className="tracking-widest">{code}</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="break-all rounded-md bg-muted px-3 py-2 text-sm">{url}</p>
        <Button onClick={share}>{copied ? "Link copiado" : "Copiar convite"}</Button>
      </CardContent>
    </Card>
  );
}
