import { createHmac, timingSafeEqual } from "node:crypto";
import { eventoPostLlamada, type EventoPostLlamada } from "@/lib/validation/elevenlabs";
import type { DatosRecogidos, LlamadaTerminada } from "./provider";

/**
 * Adaptador de ElevenLabs. Es el único archivo de la app que conoce su formato.
 * No lee variables de entorno: el secreto llega como parámetro (más fácil de probar).
 */

/** Antigüedad máxima aceptada de una firma: evita que se reenvíe un evento viejo capturado. */
export const TOLERANCIA_FIRMA_S = 30 * 60;

/**
 * Comprueba la cabecera `ElevenLabs-Signature` (`t=<unix>,v0=<hmac>`), donde
 * hmac = HMAC-SHA256 en hex de `<t>.<cuerpo sin parsear>` con el secreto del webhook.
 */
export function verificarFirma(cuerpo: string, cabecera: string | null, secreto: string, ahoraS = Date.now() / 1000): boolean {
  if (!cabecera) return false;
  const partes = Object.fromEntries(
    cabecera.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  );
  const t = Number(partes.t);
  const firma = partes.v0;
  if (!Number.isFinite(t) || !firma || !/^[0-9a-f]+$/i.test(firma)) return false;
  if (Math.abs(ahoraS - t) > TOLERANCIA_FIRMA_S) return false;

  const esperada = createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest();
  const recibida = Buffer.from(firma, "hex");
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
}

export type LecturaEvento =
  | { tipo: "llamada"; llamada: LlamadaTerminada; payloadGuardado: Record<string, unknown> }
  | { tipo: "ignorado"; motivo: string }
  | { tipo: "invalido" };

/** Convierte el cuerpo ya verificado en una llamada normalizada. */
export function leerEvento(json: unknown): LecturaEvento {
  const tipo = typeof json === "object" && json !== null ? (json as { type?: unknown }).type : undefined;
  if (typeof tipo !== "string") return { tipo: "invalido" };
  if (tipo !== "post_call_transcription") return { tipo: "ignorado", motivo: tipo };

  const parsed = eventoPostLlamada.safeParse(json);
  if (!parsed.success) return { tipo: "invalido" };
  return { tipo: "llamada", llamada: normalizar(parsed.data), payloadGuardado: recortarPayload(parsed.data) };
}

function texto(v: unknown): string | null {
  if (typeof v === "number") return String(v);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t && !/^(null|none|n\/a|desconocido)$/i.test(t) ? t.slice(0, 500) : null;
}

function siNo(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  const t = texto(v)?.toLowerCase();
  if (!t) return null;
  if (["si", "sí", "true", "yes"].includes(t)) return true;
  if (["no", "false"].includes(t)) return false;
  return null;
}

function normalizar(e: EventoPostLlamada): LlamadaTerminada {
  const d = e.data;
  // Por nombre del campo: ElevenLabs a veces indexa por id (aitem_…) y pone el nombre en `name`.
  const recogidos = new Map<string, unknown>();
  for (const [clave, dato] of Object.entries(d.analysis?.data_collection_results ?? {})) {
    recogidos.set((dato.name ?? clave).trim().toLowerCase(), dato.value);
  }
  const valor = (campo: string) => recogidos.get(campo);

  const variables = d.conversation_initiation_client_data?.dynamic_variables ?? {};
  const telefonoLlamante = texto(d.metadata.phone_call?.external_number) ?? texto(variables.system__caller_id);

  const datos: DatosRecogidos = {
    nombre: texto(valor("nombre")),
    telefono: texto(valor("telefono")),
    motivo: texto(valor("motivo")),
    quiereCita: siNo(valor("quiere_cita")),
    fechaPreferida: texto(valor("fecha_preferida")),
    idioma: texto(valor("idioma")),
  };

  const transcripcion =
    (d.transcript ?? [])
      .filter((t) => t.message && t.message.trim())
      .map((t) => `${t.role === "agent" ? "Agente" : "Cliente"}: ${t.message!.trim()}`)
      .join("\n") || null;

  return {
    proveedor: "elevenlabs",
    callId: d.conversation_id,
    agenteId: d.agent_id,
    inicio: new Date(d.metadata.start_time_unix_secs * 1000),
    duracionS: Math.round(d.metadata.call_duration_secs),
    telefonoLlamante,
    // Preferimos el campo `resumen` (en español, lo pedimos en la recogida de datos);
    // el resumen automático de ElevenLabs sale en inglés.
    resumen: (texto(valor("resumen")) ?? texto(d.analysis?.transcript_summary ?? null))?.slice(0, 2000) ?? null,
    transcripcion,
    datos,
  };
}

/**
 * Lo que se guarda en `eventos_webhook.payload`: sin transcripción ni resumen,
 * para no saltarse `empresas.transcripcion_activa`.
 */
function recortarPayload(e: EventoPostLlamada): Record<string, unknown> {
  const d = e.data;
  return {
    type: e.type,
    event_timestamp: e.event_timestamp ?? null,
    data: {
      agent_id: d.agent_id,
      conversation_id: d.conversation_id,
      status: d.status ?? null,
      metadata: {
        start_time_unix_secs: d.metadata.start_time_unix_secs,
        call_duration_secs: d.metadata.call_duration_secs,
      },
      analysis: {
        call_successful: d.analysis?.call_successful ?? null,
        data_collection_results: d.analysis?.data_collection_results ?? null,
      },
    },
  };
}
