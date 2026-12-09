import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cachedSearchPlaces } from "@/lib/places-cache";
import { getPlacesProvider } from "@/lib/places";
import { formatNear, parseNear } from "@/lib/places/near";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  // getClaims valida o JWT localmente (ES256), sem ida ao servidor de Auth.
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return NextResponse.json({ error: "Entre para buscar." }, { status: 401 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ error: "Digite pelo menos 2 letras." }, { status: 400 });
  }

  // Ponto do celular (opcional): inválido é ignorado e a busca usa a reserva (PLACES_BIAS).
  const near = parseNear(request.nextUrl.searchParams.get("near"));
  const outcome = await cachedSearchPlaces(
    q.toLowerCase(),
    process.env.PLACES_PROVIDER?.trim() || getPlacesProvider().source,
    near ? formatNear(near) : null,
  );
  if (!outcome.ok) {
    return NextResponse.json(
      { error: "Busca indisponível agora. Cadastre manualmente." },
      { status: 503 },
    );
  }
  return NextResponse.json({ results: outcome.results });
}
