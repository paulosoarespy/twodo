"use client";

import { MoreVertical } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteItem, setStatus } from "@/actions/items";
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

export function RestaurantActions({ itemId, status }: { itemId: string; status: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const target = status === "want" ? "done" : "want";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Mais opções" className="rounded-md p-2 hover:bg-muted">
          <MoreVertical className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => start(async () => void (await setStatus(itemId, target)))}>
            {target === "done" ? "Mover para Já fomos" : "Mover para Quero ir"}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setConfirm(true)}>
            Apagar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar este restaurante e todas as visitas?</AlertDialogTitle>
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
