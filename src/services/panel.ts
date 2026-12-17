import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Enums, Tables } from "@/lib/supabase/database.types";
import { diaLocal, inicioDelDia, sumarMeses, type DiaLocal } from "@/lib/fechas";

/**
 * Consultas del panel del cliente. La empresa llega siempre de la sesión
 * (lib/auth/sesion.ts); el filtro por empresa_id se suma a RLS, no la sustituye.
 */

export type Consumo = Tables<"consumo_mensual">;

function rangoMes(mes: DiaLocal, zona: string) {
  return {
    desde: inicioDelDia({ ...mes, dia: 1 }, zona).toISOString(),
    hasta: inicioDelDia(sumarMeses(mes, 1), zona).toISOString(),
  };
}

function claveMes({ anio, mes }: DiaLocal) {
  return `${anio}-${String(mes).padStart(2, "0")}-01`;
}

export async function resumenMes(empresaId: string, zona: string, ahora = new Date()) {
  const supabase = await createSupabaseServerClient();
  const hoy = diaLocal(ahora, zona);
  const anterior = sumarMeses(hoy, -1);

  const [consumo, proximas, recuperadas] = await Promise.all([
    supabase
      .from("consumo_mensual")
      .select("*")
      .eq("empresa_id", empresaId)
      .in("mes", [claveMes(hoy), claveMes(anterior)]),
    supabase
      .from("citas")
      .select("id, titulo, inicio, estado, llamada_id")
      .eq("empresa_id", empresaId)
      .gte("inicio", ahora.toISOString())
      .neq("estado", "cancelada")
      .order("inicio")
      .limit(5),
    supabase
      .from("llamadas")
      .select("id, inicio, resultado, resumen")
      .eq("empresa_id", empresaId)
      .eq("recuperada", true)
      .order("inicio", { ascending: false })
      .limit(5),
  ]);

  const actual = consumo.data?.find((c) => c.mes === claveMes(hoy)) ?? null;
  const previo = consumo.data?.find((c) => c.mes === claveMes(anterior)) ?? null;
  return {
    actual,
    previo,
    proximasCitas: proximas.data ?? [],
    ultimasRecuperadas: recuperadas.data ?? [],
    error: consumo.error ?? proximas.error ?? recuperadas.error,
  };
}

export const TAM_PAGINA = 25;

export type FiltroLlamadas = {
  resultado?: Enums<"resultado_llamada">;
  soloRecuperadas?: boolean;
  pagina: number;
};

export async function listarLlamadas(empresaId: string, filtro: FiltroLlamadas) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("llamadas")
    .select("id, inicio, duracion_s, telefono_llamante, resultado, recuperada, fuera_de_horario, resumen", {
      count: "exact",
    })
    .eq("empresa_id", empresaId)
    .order("inicio", { ascending: false })
    .range((filtro.pagina - 1) * TAM_PAGINA, filtro.pagina * TAM_PAGINA - 1);
  if (filtro.resultado) q = q.eq("resultado", filtro.resultado);
  if (filtro.soloRecuperadas) q = q.eq("recuperada", true);
  const { data, count, error } = await q;
  return { llamadas: data ?? [], total: count ?? 0, error };
}

export async function obtenerLlamada(empresaId: string, llamadaId: string) {
  const supabase = await createSupabaseServerClient();
  const [llamada, leads, citas] = await Promise.all([
    supabase.from("llamadas").select("*").eq("empresa_id", empresaId).eq("id", llamadaId).maybeSingle(),
    supabase.from("leads").select("*").eq("empresa_id", empresaId).eq("llamada_id", llamadaId),
    supabase.from("citas").select("*").eq("empresa_id", empresaId).eq("llamada_id", llamadaId),
  ]);
  return {
    llamada: llamada.data,
    lead: leads.data?.[0] ?? null,
    cita: citas.data?.[0] ?? null,
    error: llamada.error ?? leads.error ?? citas.error,
  };
}

export async function citasEntre(empresaId: string, desde: Date, hasta: Date) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("citas")
    .select("id, titulo, inicio, fin, estado, llamada_id, leads (nombre, telefono)")
    .eq("empresa_id", empresaId)
    .gte("inicio", desde.toISOString())
    .lt("inicio", hasta.toISOString())
    .order("inicio");
  return { citas: data ?? [], error };
}

export async function datosPlan(empresaId: string) {
  const supabase = await createSupabaseServerClient();
  const [empresa, historico] = await Promise.all([
    supabase
      .from("empresas")
      .select("plan, minutos_incluidos, precio_exceso_eur, ciclo_inicio, zona_horaria")
      .eq("id", empresaId)
      .single(),
    supabase
      .from("consumo_mensual")
      .select("*")
      .eq("empresa_id", empresaId)
      .order("mes", { ascending: false })
      .limit(6),
  ]);
  return { empresa: empresa.data, historico: historico.data ?? [], error: empresa.error ?? historico.error };
}

export { rangoMes };
