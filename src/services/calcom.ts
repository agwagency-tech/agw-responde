import "server-only";

/**
 * Cliente mínimo de la API v2 de Cal.com. Solo este archivo habla con Cal.com.
 * E1: comprobar que una API key y un tipo de evento son válidos.
 * Núcleo de voz (después): getSlots, createBooking.
 */

const API = "https://api.cal.com/v2";
const VERSION_EVENT_TYPES = "2024-06-14";
const TIEMPO_MAX_MS = 8000;

export type ComprobacionCalcom =
  | { ok: true; evento: { id: number; titulo: string; duracionMin: number | null } }
  | { ok: false; error: string };

async function pedir(ruta: string, apiKey: string, version?: string) {
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}` };
  if (version) headers["cal-api-version"] = version;
  return fetch(`${API}${ruta}`, { headers, cache: "no-store", signal: AbortSignal.timeout(TIEMPO_MAX_MS) });
}

/** Comprueba la key (GET /me) y que el tipo de evento existe en esa cuenta. Nunca devuelve la key. */
export async function comprobarCalcom(apiKey: string, eventTypeId: number): Promise<ComprobacionCalcom> {
  try {
    const yo = await pedir("/me", apiKey);
    if (yo.status === 401 || yo.status === 403) return { ok: false, error: "Cal.com rechaza la API key." };
    if (!yo.ok) return { ok: false, error: `Cal.com respondió ${yo.status} al comprobar la cuenta.` };

    const ev = await pedir(`/event-types/${eventTypeId}`, apiKey, VERSION_EVENT_TYPES);
    if (ev.status === 404) return { ok: false, error: "Ese tipo de evento no existe en esta cuenta de Cal.com." };
    if (!ev.ok) return { ok: false, error: `Cal.com respondió ${ev.status} al leer el tipo de evento.` };

    const cuerpo = (await ev.json()) as { data?: { id?: number; title?: string; lengthInMinutes?: number; length?: number } };
    const d = cuerpo.data;
    if (!d?.id) return { ok: false, error: "Respuesta de Cal.com sin tipo de evento." };
    return { ok: true, evento: { id: d.id, titulo: d.title ?? "Sin título", duracionMin: d.lengthInMinutes ?? d.length ?? null } };
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") return { ok: false, error: "Cal.com no respondió a tiempo." };
    return { ok: false, error: "No se pudo contactar con Cal.com." };
  }
}
