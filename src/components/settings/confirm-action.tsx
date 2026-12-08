"use client";

import { useState, useTransition, type ReactNode } from "react";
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
import { Input } from "@/components/ui/input";
import type { SettingsState } from "@/actions/settings";

type Props = {
  /** Conteúdo da linha que abre o diálogo. */
  trigger: ReactNode;
  label: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** Quando definido, só confirma depois de digitar esta palavra. */
  typeToConfirm?: string;
  onConfirm: (typed: string) => Promise<SettingsState>;
};

/** Linha de ação destrutiva com confirmação. Mostra o erro da ação no próprio diálogo. */
export function ConfirmAction({ trigger, label, title, description, confirmLabel, typeToConfirm, onConfirm }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const ready = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm;

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          setError(undefined);
          setOpen(true);
        }}
        className="w-full text-left"
      >
        {trigger}
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {typeToConfirm && (
            <Input
              aria-label={`Digite ${typeToConfirm} para confirmar`}
              placeholder={typeToConfirm}
              value={typed}
              autoCapitalize="none"
              onChange={(e) => setTyped(e.target.value)}
            />
          )}
          {error && (
            <p role="alert" className="text-body text-destructive">
              {error}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending || !ready}
              onClick={() =>
                start(async () => {
                  const result = await onConfirm(typed);
                  if (result?.error) setError(result.error);
                })
              }
            >
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
