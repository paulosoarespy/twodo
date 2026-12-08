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
import { Steps } from "./steps";

const option =
  "flex cursor-pointer items-center justify-center rounded-full transition-shadow duration-100 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";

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
      className="flex w-full flex-col gap-6"
    >
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="mode" value={mode} />

      {mode === "onboarding" && <Steps current={1} total={2} />}
      <div className="flex flex-col items-center gap-2">
        <span data-testid="preview-avatar" data-shape={shape}>
          <Avatar shape={shape} color="var(--primary)" size={96} expression="feliz" />
        </span>
        <span className="text-title-3">{name.trim() || "Seu nome"}</span>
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
        <legend className="mb-2 text-body-strong">Personagem</legend>
        <div className="flex justify-between">
          {SHAPES_LIST.map((value) => (
            <label
              key={value}
              className={cn(option, "size-[53px] bg-card shadow-soft")}
              style={shape === value ? { boxShadow: "0 0 0 2.5px var(--primary)" } : undefined}
            >
              <input
                type="radio"
                name="shape"
                value={value}
                aria-label={SHAPE_LABELS[value]}
                checked={shape === value}
                onChange={() => setShape(value)}
                className="sr-only"
              />
              <Avatar shape={value} color="var(--primary)" size={34} expression={shape === value ? "feliz" : "neutro"} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-body-strong">Cor</legend>
        <div className="flex justify-between">
          {PROFILE_COLORS.map(({ name: label, hex }) => (
            <label
              key={hex}
              className={cn(option, "size-9")}
              style={{
                backgroundColor: hex,
                // escolhida: anel branco por dentro e halo suave na própria cor, sem borda preta
                boxShadow: color.toUpperCase() === hex ? `inset 0 0 0 3px #fff, 0 0 0 4px ${hex}40` : undefined,
              }}
            >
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
        <p role="alert" className="text-body text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Salvando…" : mode === "profile" ? "Salvar" : "Continuar"}
      </Button>
    </form>
  );
}
