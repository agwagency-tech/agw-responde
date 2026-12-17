import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { diaLocal } from "@/lib/fechas";

/**
 * Consultas del panel de AGW. Solo funcionan para agw_admins: RLS devuelve
 * vacío a cualquier otro usuario.
 */

const DIAS_ERRORES = 7;

function claveMesActual(zona: string, ahora: Date) {
  const { anio, mes } = diaLocal(ahora, zona);
  return `${anio}-${String(mes).padStart(2, "0")}-01`;
}

export async function listarClientes(ahora = new Date()) {
  const supabase = await createSupabaseServerClient();
  const haceDias = new Date(ahora.getTime() - DIAS_ERRORES * 86_400_000).toISOString();

  const [empresas, consumo, errores] = await Promise.all([
    supabase.from("empresas").select("id, nombre, sector, plan, minutos_incluidos, zona_horaria").order("nombre"),
    supabase.from("consumo_mensual").select("empresa_id, mes, llamadas, recuperadas, minutos_usados, minutos_exceso"),
    supabase.from("eventos_webhook").select("empresa_id").not("error", "is", null).gte("recibido_en", haceDias),
  ]);
  if (empresas.error) return { clientes: [], erroresSinEmpresa: 0, error: empresas.error };

  const ultimas = await Promise.all(
    empresas.data.map((e) =>
      supabase.from("llamadas").select("inicio").eq("empresa_id", e.id).order("inicio", { ascending: false }).limit(1).maybeSingle(),
    ),
  );

  const erroresPorEmpresa = new Map<string | null, number>();
  for (const ev of errores.data ?? []) erroresPorEmpresa.set(ev.empresa_id, (erroresPorEmpresa.get(ev.empresa_id) ?? 0) + 1);

  const clientes = empresas.data.map((e, i) => {
    const mes = (consumo.data ?? []).find((c) => c.empresa_id === e.id && c.mes === claveMesActual(e.zona_horaria, ahora));
    return {
      ...e,
      llamadasMes: mes?.llamadas ?? 0,
      recuperadasMes: mes?.recuperadas ?? 0,
      minutosMes: mes?.minutos_usados ?? 0,
      excesoMes: mes?.minutos_exceso ?? 0,
      ultimaLlamada: ultimas[i]?.data?.inicio ?? null,
      erroresWebhook: erroresPorEmpresa.get(e.id) ?? 0,
    };
  });

  return {
    clientes,
    erroresSinEmpresa: erroresPorEmpresa.get(null) ?? 0,
    error: consumo.error ?? errores.error,
  };
}

export async function obtenerEmpresa(empresaId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("empresas").select("*").eq("id", empresaId).maybeSingle();
  return { empresa: data, error };
}

export async function erroresWebhook(empresaId: string | null, limite = 20) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("eventos_webhook")
    .select("id, proveedor, evento_id, recibido_en, error")
    .not("error", "is", null)
    .order("recibido_en", { ascending: false })
    .limit(limite);
  q = empresaId ? q.eq("empresa_id", empresaId) : q.is("empresa_id", null);
  const { data, error } = await q;
  return { errores: data ?? [], error };
}

export { DIAS_ERRORES };
