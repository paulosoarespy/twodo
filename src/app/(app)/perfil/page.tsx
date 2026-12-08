import { redirect } from "next/navigation";

/** A antiga /perfil virou a aba de ajustes. */
export default function ProfilePage() {
  redirect("/configuracoes");
}
