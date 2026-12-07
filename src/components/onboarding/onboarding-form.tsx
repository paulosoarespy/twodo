"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { saveProfile, type FormState } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_COLOR, PROFILE_COLORS, userThemeStyle } from "@/lib/theme";
import { ICONS } from "@/lib/validation";
import { cn } from "@/lib/utils";

const option =
  "flex cursor-pointer items-center justify-center rounded-full ring-offset-2 ring-offset-background has-[:checked]:ring-2 has-[:checked]:ring-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring";

export function OnboardingForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>(ICONS[0]);
  const [color, setColor] = useState<string>(DEFAULT_COLOR);

  return (
    <form
      action={action}
      data-testid="preview"
      style={userThemeStyle(color) as CSSProperties}
      className="flex w-full max-w-sm flex-col gap-6"
    >
      <input type="hidden" name="next" value={next} />

      <div className="flex flex-col items-center gap-2">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary text-3xl">
          {icon}
        </span>
        <span className="text-lg font-medium">{name.trim() || "Seu nome"}</span>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="display_name">Nome</Label>
        <Input
          id="display_name"
          name="display_name"
          maxLength={30}
          required
          autoComplete="nickname"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Ícone</legend>
        <div className="grid grid-cols-6 gap-2">
          {ICONS.map((value) => (
            <label key={value} className={cn(option, "size-11 bg-muted text-2xl")}>
              <input
                type="radio"
                name="icon"
                value={value}
                aria-label={`Ícone ${value}`}
                checked={icon === value}
                onChange={() => setIcon(value)}
                className="sr-only"
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Cor</legend>
        <div className="grid grid-cols-8 gap-2">
          {PROFILE_COLORS.map(({ name, hex: value }) => (
            <label key={value} className={cn(option, "size-8")} style={{ backgroundColor: value }}>
              <input
                type="radio"
                name="color"
                value={value}
                aria-label={name}
                checked={color === value}
                onChange={() => setColor(value)}
                className="sr-only"
              />
            </label>
          ))}
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Salvando…" : "Continuar"}
      </Button>
    </form>
  );
}
