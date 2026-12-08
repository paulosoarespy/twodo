"use client";

import { useState } from "react";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { Avatar } from "./avatar";

type Props = {
  shape: AvatarShape;
  color: string;
  /** URL da foto (quando a pessoa escolheu foto). Se falhar, mostra a forma. */
  photo?: string | null;
  size?: number;
  title?: string;
  className?: string;
};

/** Avatar de uma pessoa: a foto, se ela escolheu foto, ou o personagem. */
export function MemberAvatar({ shape, color, photo, size = 28, title, className }: Props) {
  const [failed, setFailed] = useState(false);
  if (photo && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- foto pequena de host externo (Google ou Storage)
      <img
        src={photo}
        width={size}
        height={size}
        alt={title ?? ""}
        role={title ? "img" : "presentation"}
        aria-label={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ${className ?? ""}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return <Avatar shape={shape} color={color} size={size} title={title} className={className} />;
}
