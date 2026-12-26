import { NextResponse } from "next/server";

/** Versão publicada. O app aberto compara com a própria para saber se há atualização. */
export function GET() {
  return NextResponse.json({ version: process.env.APP_VERSION ?? "" });
}
