import { formatNear, parseNear } from "./near";

const KEY = "twodo:near";
let asked = false;

/** Ponto guardado nesta aba ("lon,lat" arredondado), ou `null`. */
export function readNear(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/**
 * Pede a localização uma vez por aba, só quando a pessoa vai buscar restaurante.
 * Guarda arredondada (~1 km) no `sessionStorage`. Negou ou falhou: nada acontece,
 * e a busca segue com a reserva do servidor (`PLACES_BIAS`).
 */
export function requestNear(): void {
  if (asked || readNear() || typeof navigator === "undefined" || !navigator.geolocation) return;
  asked = true;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const near = parseNear(`${coords.longitude},${coords.latitude}`);
      if (!near) return;
      try {
        sessionStorage.setItem(KEY, formatNear(near));
      } catch {
        // aba privada sem storage: segue sem o ponto
      }
    },
    () => {},
    { timeout: 5000, maximumAge: 3600_000, enableHighAccuracy: false },
  );
}

/** Só para testes: volta a poder pedir. */
export function resetNearForTests(): void {
  asked = false;
}
