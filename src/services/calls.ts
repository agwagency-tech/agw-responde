import "server-only";
import { fueraDeHorario } from "@/lib/horario";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/database.types";
import { serverEnv } from "@/config/env";
import { textoHueco } from "./agenda";
import { revisarConsumo } from "./consumo";
import { avisarCliente } from "./notify";
import type { LlamadaTerminada } from "./voice/provider";

/**
 * Registro de llamadas terminadas. Lo llama la ruta del webhook de voz tras
 * verificar la firma. Usa la secret key: la empresa sale SIEMPRE del id del
 * agente (empresas.voice_agent_id), nunca de otro dato de la petición.
 */

type Resultado = Database["public"]["Enums"]["resultado_llamada"];
type MotivoDesvio = Database["public"]["Enums"]["motivo_desvio"];

/** Llamadas más cortas que esto y sin datos se cuentan como colgadas. */
const SEGUNDOS_COLGADA = 15;

export type Clasificacion = {
  resultado: Resultado;
  fueraDeHorario: boolean;
  motivoDesvio: MotivoDesvio;
  crearLead: boolean;
};

/** Decide resultado, horario y si hay lead. Función pura: se prueba sin base de datos. */
export function clasificarLlamada(
  llamada: LlamadaTerminada,
  empresa: { horario: unknown; zona_horaria: string },
): Clasificacion {
  const { nombre, telefono } = llamada.datos;
  const crearLead = Boolean(nombre || telefono);
  const resultado: Resultado = crearLead ? "lead" : llamada.duracionS < SEGUNDOS_COLGADA ? "colgada" : "info";

  const fuera = fueraDeHorario(empresa.horario, llamada.inicio, empresa.zona_horaria);
  // "sin_contestar" llegará cuando el desvío diga por qué entró la llamada.
  const motivoDesvio: MotivoDesvio = fuera ? "fuera_horario" : "desconocido";
  return { resultado, fueraDeHorario: fuera === true, motivoDesvio, crearLead };
}

export type Registro = "registrada" | "duplicada" | "agente_desconocido";

export async function registrarLlamada(llamada: LlamadaTerminada, payload: Record<string, unknown>): Promise<Registro> {
  const supabase = createSupabaseAdminClient();

  const { data: empresa, error: errEmpresa } = await supabase
    .from("empresas")
    .select("id, nombre, sector, horario, zona_horaria, transcripcion_activa, precio_exceso_eur")
    .eq("voice_agent_id", llamada.agenteId)
    .maybeSingle();
  if (errEmpresa) throw new Error("No se pudo buscar la empresa del agente.");

  // 1. Evento (idempotencia por proveedor + id de conversación).
  const { error: errEvento } = await supabase.from("eventos_webhook").insert({
    proveedor: llamada.proveedor,
    evento_id: llamada.callId,
    empresa_id: empresa?.id ?? null,
    payload: payload as { [key: string]: Json },
  });
  if (errEvento) {
    if (errEvento.code !== "23505") throw new Error("No se pudo guardar el evento.");
    const { data: previo } = await supabase
      .from("eventos_webhook")
      .select("procesado_en")
      .eq("proveedor", llamada.proveedor)
      .eq("evento_id", llamada.callId)
      .maybeSingle();
    if (previo?.procesado_en) return "duplicada";
    // Un intento anterior falló a medias: se reintenta el registro.
  }

  const marcar = (error: string | null) =>
    supabase
      .from("eventos_webhook")
      .update({ procesado_en: new Date().toISOString(), error, empresa_id: empresa?.id ?? null })
      .eq("proveedor", llamada.proveedor)
      .eq("evento_id", llamada.callId);

  if (!empresa) {
    await marcar("Agente sin empresa: asigna su ID en la ficha de la empresa.");
    return "agente_desconocido";
  }

  try {
    const c = clasificarLlamada(llamada, empresa);

    // 2. Llamada (única por proveedor + id: un reintento no la duplica).
    const { error: errLlamada } = await supabase.from("llamadas").upsert(
      {
        empresa_id: empresa.id,
        proveedor: llamada.proveedor,
        proveedor_call_id: llamada.callId,
        inicio: llamada.inicio.toISOString(),
        duracion_s: llamada.duracionS,
        duracion_facturable_s: llamada.duracionS,
        telefono_llamante: llamada.telefonoLlamante,
        motivo_desvio: c.motivoDesvio,
        fuera_de_horario: c.fueraDeHorario,
        resultado: c.resultado,
        resumen: llamada.resumen,
        transcripcion: empresa.transcripcion_activa ? llamada.transcripcion : null,
        idioma: llamada.datos.idioma,
      },
      { onConflict: "proveedor,proveedor_call_id", ignoreDuplicates: true },
    );
    if (errLlamada) throw new Error("No se pudo guardar la llamada.");

    const { data: fila, error: errFila } = await supabase
      .from("llamadas")
      .select("id")
      .eq("proveedor", llamada.proveedor)
      .eq("proveedor_call_id", llamada.callId)
      .single();
    if (errFila) throw new Error("No se encontró la llamada guardada.");

    // 3. Citas que el agente reservó durante la llamada (llevan el id de la conversación).
    const { data: citas, error: errCitas } = await supabase
      .from("citas")
      .update({ llamada_id: fila.id })
      .eq("empresa_id", empresa.id)
      .eq("proveedor_call_id", llamada.callId)
      .select("id, inicio")
      .order("inicio");
    if (errCitas) throw new Error("No se pudieron enlazar las citas.");
    const hayCita = (citas?.length ?? 0) > 0;
    if (hayCita && c.resultado !== "cita") {
      const { error: errResultado } = await supabase.from("llamadas").update({ resultado: "cita" }).eq("id", fila.id);
      if (errResultado) throw new Error("No se pudo marcar la llamada como cita.");
    }

    // 4. Lead, una sola vez por llamada.
    let leadId: string | null = null;
    let leadNuevo = false;
    if (c.crearLead || hayCita) {
      const { data: previos } = await supabase
        .from("leads")
        .select("id")
        .eq("empresa_id", empresa.id)
        .eq("llamada_id", fila.id)
        .limit(1);
      leadId = previos?.[0]?.id ?? null;
      if (!leadId) {
        const { nombre, telefono, motivo, quiereCita, fechaPreferida } = llamada.datos;
        const { data: lead, error: errLead } = await supabase
          .from("leads")
          .insert({
            empresa_id: empresa.id,
            llamada_id: fila.id,
            nombre,
            telefono: telefono ?? llamada.telefonoLlamante,
            motivo,
            datos: { quiere_cita: hayCita || quiereCita, fecha_preferida: fechaPreferida },
          })
          .select("id")
          .single();
        if (errLead) throw new Error("No se pudo guardar el lead.");
        leadId = lead.id;
        leadNuevo = true;
      }
    }
    if (hayCita && leadId) {
      const { error: errEnlace } = await supabase
        .from("citas")
        .update({ lead_id: leadId })
        .eq("empresa_id", empresa.id)
        .eq("proveedor_call_id", llamada.callId)
        .is("lead_id", null);
      if (errEnlace) throw new Error("No se pudo enlazar la cita con el lead.");
    }

    await marcar(null);

    // 5. Aviso al cliente, solo la primera vez que se crea el lead (un reintento no reenvía).
    if (leadNuevo) {
      const { nombre, telefono, motivo } = llamada.datos;
      await avisarCliente(empresa.id, {
        empresa: empresa.nombre,
        sector: empresa.sector,
        nombre,
        telefono: telefono ?? llamada.telefonoLlamante,
        motivo,
        cita: hayCita && citas?.[0] ? textoHueco(new Date(citas[0].inicio), empresa.zona_horaria) : null,
        fueraDeHorario: c.fueraDeHorario,
        enlace: `${serverEnv().APP_URL}/panel/llamadas/${fila.id}`,
      });
    }

    // 6. Minutos del mes: aviso al 80 % y al 100 % (una vez por mes y umbral).
    try {
      await revisarConsumo(empresa, llamada.inicio);
    } catch (e) {
      console.error("[consumo] revisión fallida", e instanceof Error ? e.message : "desconocido");
    }
    return "registrada";
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : "Error desconocido.";
    await supabase
      .from("eventos_webhook")
      .update({ error: mensaje })
      .eq("proveedor", llamada.proveedor)
      .eq("evento_id", llamada.callId);
    throw e;
  }
}
