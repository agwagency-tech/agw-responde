import "server-only";
import { diaLocal, inicioDelDia, sumarDias, type DiaLocal } from "@/lib/fechas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PedirHuecos, PedirReserva } from "@/lib/validation/herramientas";
import { buscarHuecos, crearReserva } from "./calcom";

/**
 * Agenda durante la llamada: lo que piden las herramientas del agente de voz.
 * La empresa sale SIEMPRE del id del agente (empresas.voice_agent_id).
 * Las respuestas llevan `mensaje`: el agente lo usa para hablar con quien llama.
 */

export type RespuestaHerramienta = { ok: boolean; mensaje: string; [clave: string]: unknown };

/** Días que se miran desde el día pedido (incluido). */
const DIAS_A_MIRAR = 3;
/** Huecos que se ofrecen como mucho: más se hace largo por teléfono. */
const MAX_HUECOS = 6;
const MAX_POR_DIA = 3;

const SIN_AGENDA: RespuestaHerramienta = {
  ok: false,
  mensaje: "La agenda no está disponible ahora. Toma nota de nombre, teléfono y preferencia y di que el equipo confirmará la cita.",
};

type EmpresaAgenda = { id: string; zona_horaria: string; calcom_event_type_id: number | null };

async function empresaYClave(agenteId: string) {
  const supabase = createSupabaseAdminClient();
  const { data: empresa } = await supabase
    .from("empresas")
    .select("id, zona_horaria, calcom_event_type_id")
    .eq("voice_agent_id", agenteId)
    .maybeSingle<EmpresaAgenda>();
  if (!empresa) {
    console.warn("[voice/tools] ninguna empresa tiene el agente", agenteId.slice(0, 40));
    return { supabase, empresa: null, clave: null };
  }
  if (!empresa.calcom_event_type_id) {
    console.warn("[voice/tools] la empresa no tiene tipo de evento de Cal.com", empresa.id);
    return { supabase, empresa: null, clave: null };
  }
  const { data: clave } = await supabase.rpc("calcom_leer_clave", { p_empresa: empresa.id });
  if (!clave) console.warn("[voice/tools] la empresa no tiene clave de Cal.com en Vault", empresa.id);
  return { supabase, empresa, clave: clave || null };
}

/** "martes 23 de diciembre a las 10:00", en la zona de la empresa. */
export function textoHueco(instante: Date, zona: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("es-ES", {
      timeZone: zona,
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instante)
      .map((x) => [x.type, x.value]),
  );
  return `${p.weekday} ${p.day} de ${p.month} a las ${p.hour}:${p.minute}`;
}

/** Instante con el desfase de la zona (2026-12-23T10:00:00+01:00): el modelo lo copia tal cual. */
export function isoLocal(instante: Date, zona: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zona,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "longOffset",
    })
      .formatToParts(instante)
      .map((x) => [x.type, x.value]),
  );
  const desfase = p.timeZoneName === "GMT" ? "+00:00" : String(p.timeZoneName).replace("GMT", "");
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00${desfase}`;
}

/** Rango a consultar: del día pedido (o de hoy) a DIAS_A_MIRAR días después, nunca antes de ahora. */
export function rangoBusqueda(fecha: string | null | undefined, ahora: Date, zona: string): { desde: Date; hasta: Date } {
  const hoy = diaLocal(ahora, zona);
  let dia: DiaLocal = hoy;
  if (fecha) {
    const [anio, mes, d] = fecha.split("-").map(Number);
    const pedido = { anio, mes, dia: d };
    if (inicioDelDia(pedido, zona) > inicioDelDia(hoy, zona)) dia = pedido;
  }
  const desde = new Date(Math.max(inicioDelDia(dia, zona).getTime(), ahora.getTime()));
  return { desde, hasta: inicioDelDia(sumarDias(dia, DIAS_A_MIRAR), zona) };
}

/** Elige pocos huecos y repartidos: como mucho MAX_POR_DIA por día y MAX_HUECOS en total. */
export function elegirHuecos(inicios: Date[], ahora: Date, zona: string): Date[] {
  const porDia = new Map<string, number>();
  const elegidos: Date[] = [];
  for (const h of inicios) {
    if (h <= ahora) continue;
    const { anio, mes, dia } = diaLocal(h, zona);
    const clave = `${anio}-${mes}-${dia}`;
    const n = porDia.get(clave) ?? 0;
    if (n >= MAX_POR_DIA) continue;
    porDia.set(clave, n + 1);
    elegidos.push(h);
    if (elegidos.length >= MAX_HUECOS) break;
  }
  return elegidos;
}

/** Teléfono en E.164 para Cal.com. Números españoles de 9 cifras → +34. Otro formato → null. */
export function telefonoE164(texto: string | null | undefined): string | null {
  if (!texto) return null;
  const limpio = texto.replace(/[\s().-]/g, "");
  if (/^\+\d{8,15}$/.test(limpio)) return limpio;
  if (/^00\d{8,15}$/.test(limpio)) return `+${limpio.slice(2)}`;
  if (/^[6789]\d{8}$/.test(limpio)) return `+34${limpio}`;
  return null;
}

export async function huecosParaAgente(pedido: PedirHuecos, ahora = new Date()): Promise<RespuestaHerramienta> {
  const { empresa, clave } = await empresaYClave(pedido.agente_id);
  if (!empresa || !clave || !empresa.calcom_event_type_id) return SIN_AGENDA;

  const zona = empresa.zona_horaria;
  const { desde, hasta } = rangoBusqueda(pedido.fecha, ahora, zona);
  const r = await buscarHuecos(clave, empresa.calcom_event_type_id, desde, hasta);
  if (!r.ok) {
    console.error("[voice/tools/huecos]", r.error);
    return SIN_AGENDA;
  }
  const huecos = elegirHuecos(r.inicios, ahora, zona).map((h) => ({ inicio: isoLocal(h, zona), texto: textoHueco(h, zona) }));
  console.info("[voice/tools/huecos]", r.inicios.length, "huecos en Cal.com,", huecos.length, "ofrecidos");
  if (huecos.length === 0) {
    return {
      ok: true,
      huecos: [],
      mensaje: "No hay huecos libres esos días. Pregunta si le va bien otro día y vuelve a consultar con esa fecha.",
    };
  }
  return {
    ok: true,
    huecos,
    mensaje: "Ofrece dos o tres de estos huecos con su texto. Para reservar, usa el campo inicio del hueco elegido sin cambiarlo.",
  };
}

export async function reservarParaAgente(pedido: PedirReserva, ahora = new Date()): Promise<RespuestaHerramienta> {
  const inicio = new Date(pedido.inicio);
  if (inicio <= ahora) {
    return { ok: false, mensaje: "Esa hora ya ha pasado. Consulta los huecos otra vez y ofrece uno nuevo." };
  }

  const { supabase, empresa, clave } = await empresaYClave(pedido.agente_id);
  if (!empresa || !clave || !empresa.calcom_event_type_id) return SIN_AGENDA;

  const telefono = telefonoE164(pedido.telefono) ?? telefonoE164(pedido.telefono_llamante);
  const r = await crearReserva(clave, {
    eventTypeId: empresa.calcom_event_type_id,
    inicio,
    nombre: pedido.nombre,
    telefono,
    zonaHoraria: empresa.zona_horaria,
    llamadaId: pedido.llamada_id ?? null,
  });
  if (!r.ok) {
    console.error("[voice/tools/reservar]", r.error);
    if (r.ocupado) {
      return { ok: false, mensaje: "Ese hueco acaba de ocuparse. Consulta los huecos otra vez y ofrece otro." };
    }
    return SIN_AGENDA;
  }

  // La cita existe en Cal.com: se guarda con su uid. Si falla el guardado, la cita sigue siendo válida.
  const { error } = await supabase.from("citas").upsert(
    {
      empresa_id: empresa.id,
      cita_externa_id: r.uid,
      titulo: `Cita con ${pedido.nombre}`,
      inicio: r.inicio.toISOString(),
      fin: r.fin.toISOString(),
      proveedor_call_id: pedido.llamada_id ?? null,
    },
    { onConflict: "cita_externa_id", ignoreDuplicates: true },
  );
  if (error) console.error("[voice/tools/reservar] cita creada en Cal.com sin guardar", r.uid, error.code);

  return {
    ok: true,
    cita: { inicio: isoLocal(r.inicio, empresa.zona_horaria), texto: textoHueco(r.inicio, empresa.zona_horaria) },
    mensaje: `Cita confirmada para el ${textoHueco(r.inicio, empresa.zona_horaria)}. Díselo a quien llama.`,
  };
}
