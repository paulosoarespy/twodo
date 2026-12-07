"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { saveProfile, type FormState } from "@/actions/profile";
import { Avatar } from "@/components/brand/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SHAPE_LABELS, SHAPES_LIST, type AvatarShape } from "@/lib/avatar-shapes";
import { DEFAULT_COLOR, PROFILE_COLORS, userThemeStyle } from "@/lib/theme";
import { cn } from "@/lib/utils";

const option =
  "flex cursor-pointer items-center justify-center rounded-full ring-offset-2 ring-offset-background has-[:checked]:ring-2 has-[:checked]:ring-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring";

type Props = {
  next: string;
  /** `profile`: edição em /perfil (botão "Salvar", não marca onboarding). */
  mode?: "onboarding" | "profile";
  initial?: { display_name: string | null; shape: AvatarShape; color: string | null };
};

export function OnboardingForm({ next, mode = "onboarding", initial }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  const [name, setName] = useState(initial?.display_name ?? "");
  const [shape, setShape] = useState<AvatarShape>(initial?.shape ?? SHAPES_LIST[0]);
  const [color, setColor] = useState<string>(initial?.color ?? DEFAULT_COLOR);

  return (
    <form
      action={action}
      data-testid="preview"
      style={userThemeStyle(color) as CSSProperties}
      className="flex w-full max-w-sm flex-col gap-6"
    >
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="mode" value={mode} />

      <div className="flex flex-col items-center gap-2">
        <span data-testid="preview-avatar" data-shape={shape}>
          <Avatar shape={shape} color="var(--primary)" size={72} />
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
        <legend className="mb-2 text-sm font-medium">Personagem</legend>
        <div className="grid grid-cols-6 gap-2">
          {SHAPES_LIST.map((value) => (
            <label key={value} className={cn(option, "size-12 bg-muted")}>
              <input
                type="radio"
                name="shape"
                value={value}
                aria-label={SHAPE_LABELS[value]}
                checked={shape === value}
                onChange={() => setShape(value)}
                className="sr-only"
              />
              <Avatar shape={value} color="var(--primary)" size={32} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Cor</legend>
        <div className="grid grid-cols-8 gap-2">
          {PROFILE_COLORS.map(({ name: label, hex }) => (
            <label key={hex} className={cn(option, "size-8")} style={{ backgroundColor: hex }}>
              <input
                type="radio"
                name="color"
                value={hex}
                aria-label={label}
                checked={color.toUpperCase() === hex}
                onChange={() => setColor(hex)}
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
        {pending ? "Salvando…" : mode === "profile" ? "Salvar" : "Continuar"}
      </Button>
    </form>
  );
}
