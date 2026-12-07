"use client";

import { MoreVertical, Repeat } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { deleteItem, setStatus, toggleRewatch } from "@/actions/items";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function RewatchButton({ itemId, rewatch }: { itemId: string; rewatch: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(rewatch);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={optimistic ? "Tirar de Rever" : "Quero rever"}
      aria-pressed={optimistic}
      onClick={() =>
        start(async () => {
          setOptimistic(!optimistic);
          await toggleRewatch(itemId);
        })
      }
      className="p-2"
    >
      <Repeat className={cn("size-5", optimistic ? "text-primary" : "text-muted-foreground")} />
    </button>
  );
}

export function MovieActions({ itemId, status }: { itemId: string; status: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Mais opções" className="rounded-md p-2 hover:bg-muted">
          <MoreVertical className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {status === "done" && (
            <DropdownMenuItem onClick={() => start(async () => void (await setStatus(itemId, "want")))}>
              Voltar para Quero assistir
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={() => setConfirm(true)}>
            Apagar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar este filme, as sessões e as notas?</AlertDialogTitle>
            <AlertDialogDescription>As fotos também serão apagadas. Não dá para desfazer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() => start(async () => void (await deleteItem(itemId)))}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
