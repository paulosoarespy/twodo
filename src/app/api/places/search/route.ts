import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PlacesUnavailableError } from "@/lib/places";
import { cachedSearchPlaces } from "@/lib/places-cache";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre para buscar." }, { status: 401 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ error: "Digite pelo menos 2 letras." }, { status: 400 });
  }

  try {
    const results = await cachedSearchPlaces(q);
    return NextResponse.json({ results });
  } catch (err) {
    if (err instanceof PlacesUnavailableError) {
      return NextResponse.json(
        { error: "Busca indisponível agora. Cadastre manualmente." },
        { status: 503 },
      );
    }
    throw err;
  }
}
