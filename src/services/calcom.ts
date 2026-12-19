import "server-only";

/**
 * Cliente mínimo de la API v2 de Cal.com. Solo este archivo habla con Cal.com.
 * E1: comprobar que una API key y un tipo de evento son válidos.
 * V2: consultar huecos libres y crear reservas durante la llamada.
 */

const API = "https://api.cal.com/v2";
const VERSION_EVENT_TYPES = "2024-06-14";
const VERSION_SLOTS = "2024-09-04";
const VERSION_BOOKINGS = "2026-02-25";
const TIEMPO_MAX_MS = 8000;

export type ComprobacionCalcom =
  | { ok: true; evento: { id: number; titulo: string; duracionMin: number | null } }
  | { ok: false; error: string };

async function pedir(ruta: string, apiKey: string, version?: string, cuerpo?: unknown) {
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}` };
  if (version) headers["cal-api-version"] = version;
  if (cuerpo !== undefined) headers["content-type"] = "application/json";
  return fetch(`${API}${ruta}`, {
    method: cuerpo === undefined ? "GET" : "POST",
    headers,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    cache: "no-store",
    signal: AbortSignal.timeout(TIEMPO_MAX_MS),
  });
}

function errorDeRed(e: unknown): string {
  if (e instanceof Error && e.name === "TimeoutError") return "Cal.com no respondió a tiempo.";
  return "No se pudo contactar con Cal.com.";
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

export type Huecos = { ok: true; inicios: Date[] } | { ok: false; error: string };

/**
 * Huecos libres de un tipo de evento entre dos instantes (GET /v2/slots).
 * Devuelve los inicios ordenados; Cal.com ya aplica horario, antelación mínima y citas existentes.
 */
export async function buscarHuecos(apiKey: string, eventTypeId: number, desde: Date, hasta: Date): Promise<Huecos> {
  const q = new URLSearchParams({
    eventTypeId: String(eventTypeId),
    start: desde.toISOString(),
    end: hasta.toISOString(),
    timeZone: "UTC",
  });
  try {
    const r = await pedir(`/slots?${q}`, apiKey, VERSION_SLOTS);
    if (r.status === 401 || r.status === 403) return { ok: false, error: "Cal.com rechaza la API key." };
    if (!r.ok) return { ok: false, error: `Cal.com respondió ${r.status} al pedir huecos.` };
    const cuerpo = (await r.json()) as { data?: Record<string, (string | { start?: string })[]> };
    const inicios = Object.values(cuerpo.data ?? {})
      .flat()
      .map((h) => new Date(typeof h === "string" ? h : (h.start ?? "")))
      .filter((d) => !Number.isNaN(d.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());
    return { ok: true, inicios };
  } catch (e) {
    return { ok: false, error: errorDeRed(e) };
  }
}

export type DatosReserva = {
  eventTypeId: number;
  inicio: Date;
  nombre: string;
  /** En formato E.164 (+34…) o null: Cal.com rechaza otros formatos. */
  telefono: string | null;
  zonaHoraria: string;
  /** Id de la conversación de voz, para cruzar la reserva con la llamada. */
  llamadaId: string | null;
};

export type Reserva =
  | { ok: true; uid: string; inicio: Date; fin: Date }
  | { ok: false; ocupado: boolean; error: string };

/**
 * Por teléfono no se pide email. Si el tipo de evento lo exige, se reintenta una
 * vez con esta dirección de relleno (no recibe correo) para no perder la cita.
 */
export const EMAIL_SIN_EMAIL = "sin-email@agwresponde.com";

/** Crea la reserva (POST /v2/bookings). Sin uid no hay reserva: se trata como fallo. */
export async function crearReserva(apiKey: string, datos: DatosReserva): Promise<Reserva> {
  const primera = await intentarReserva(apiKey, datos, null);
  if (!primera.ok && !primera.ocupado && /email/i.test(primera.error)) {
    return intentarReserva(apiKey, datos, EMAIL_SIN_EMAIL);
  }
  return primera;
}

async function intentarReserva(apiKey: string, datos: DatosReserva, email: string | null): Promise<Reserva> {
  const attendee: Record<string, string> = { name: datos.nombre, timeZone: datos.zonaHoraria, language: "es" };
  if (email) attendee.email = email;
  if (datos.telefono) attendee.phoneNumber = datos.telefono;
  const metadata: Record<string, string> = { origen: "agente_voz" };
  if (datos.telefono) metadata.telefono = datos.telefono;
  if (datos.llamadaId) metadata.llamada = datos.llamadaId;
  const cuerpo = { start: datos.inicio.toISOString(), eventTypeId: datos.eventTypeId, attendee, metadata };
  try {
    const r = await pedir("/bookings", apiKey, VERSION_BOOKINGS, cuerpo);
    const json = (await r.json().catch(() => ({}))) as {
      data?: { uid?: string; start?: string; end?: string } | { uid?: string; start?: string; end?: string }[];
      error?: { message?: string };
      message?: string;
    };
    if (r.status === 401 || r.status === 403) return { ok: false, ocupado: false, error: "Cal.com rechaza la API key." };
    if (!r.ok) {
      const mensaje = json.error?.message ?? json.message ?? "";
      // Cal.com responde 400/409 cuando el hueco ya no está libre.
      const ocupado = r.status === 409 || /not available|no longer available|already (has )?booked|taken|conflict/i.test(mensaje);
      return { ok: false, ocupado, error: `Cal.com respondió ${r.status}${mensaje ? `: ${mensaje.slice(0, 200)}` : ""}.` };
    }
    const d = Array.isArray(json.data) ? json.data[0] : json.data;
    if (!d?.uid || !d.start || !d.end) return { ok: false, ocupado: false, error: "Cal.com no devolvió el uid de la reserva." };
    return { ok: true, uid: d.uid, inicio: new Date(d.start), fin: new Date(d.end) };
  } catch (e) {
    return { ok: false, ocupado: false, error: errorDeRed(e) };
  }
}
