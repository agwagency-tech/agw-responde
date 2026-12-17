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

/**
 * Lo que pega el admin: el enlace de reserva (cal.com/usuario/slug), solo el slug o el id numérico.
 * Devuelve el id si es un número, o el slug del evento si es un enlace.
 */
export function leerReferenciaEvento(texto: string): { id: number } | { slug: string } | null {
  const t = texto.trim();
  if (/^\d+$/.test(t)) return { id: Number(t) };
  const sinQuery = t.split(/[?#]/)[0].replace(/\/+$/, "");
  // Enlace de edición de la app: app.cal.com/event-types/123
  const edicion = sinQuery.match(/event-types\/(\d+)$/);
  if (edicion) return { id: Number(edicion[1]) };
  const partes = sinQuery.replace(/^https?:\/\//, "").split("/").filter(Boolean);
  const slug = partes.at(-1);
  if (!slug || partes.length === 1 && slug.includes(".")) return null;
  return /^[a-z0-9][a-z0-9-]*$/i.test(slug) ? { slug: slug.toLowerCase() } : null;
}

type EventoCalcom = { id: number; title?: string; slug?: string; lengthInMinutes?: number; length?: number };

/** Busca en la cuenta de la key el tipo de evento con ese slug. */
export async function resolverSlug(apiKey: string, slug: string): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  try {
    const r = await pedir("/event-types", apiKey, VERSION_EVENT_TYPES);
    if (r.status === 401 || r.status === 403) return { ok: false, error: "Cal.com rechaza la API key." };
    if (!r.ok) return { ok: false, error: `Cal.com respondió ${r.status} al listar los eventos.` };
    const cuerpo = (await r.json()) as { data?: EventoCalcom[] | { eventTypeGroups?: { eventTypes?: EventoCalcom[] }[] } };
    const lista = Array.isArray(cuerpo.data)
      ? cuerpo.data
      : (cuerpo.data?.eventTypeGroups ?? []).flatMap((g) => g.eventTypes ?? []);
    const evento = lista.find((e) => e.slug?.toLowerCase() === slug);
    if (!evento) {
      const disponibles = lista.map((e) => e.slug).filter(Boolean).join(", ");
      return { ok: false, error: `No hay ningún evento «${slug}» en esta cuenta.${disponibles ? ` Eventos: ${disponibles}.` : ""}` };
    }
    return { ok: true, id: evento.id };
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") return { ok: false, error: "Cal.com no respondió a tiempo." };
    return { ok: false, error: "No se pudo contactar con Cal.com." };
  }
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
