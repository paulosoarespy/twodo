import { GalleryHorizontal, LayoutList } from "lucide-react";
import { GlassIconLink } from "./glass-icon-link";

/** Alterna entre prateleiras e a lista inteira (um embaixo do outro). Mostra a outra opção. */
export function ViewToggle({ view, listHref, shelvesHref }: { view: "list" | "shelves"; listHref: string; shelvesHref: string }) {
  return view === "list" ? (
    <GlassIconLink href={shelvesHref} label="Ver em prateleiras" icon={GalleryHorizontal} className="size-11" />
  ) : (
    <GlassIconLink href={listHref} label="Ver em lista" icon={LayoutList} className="size-11" />
  );
}
