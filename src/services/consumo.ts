import "server-only";
import { serverEnv } from "@/config/env";
import { diaLocal } from "@/lib/fechas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { avisarConsumo } from "./notify";

/**
 * Control de minutos: tras registrar una llamada, mira el consumo del mes y
 * avisa al 80 % y al 100 % del plan. Cada aviso se envía una vez por mes
 * (clave primaria de avisos_consumo). Si el envío falla, no se reintenta.
 */

export const UMBRALES = [80, 100] as const;
type Umbral = (typeof UMBRALES)[number];

/** Umbrales alcanzados con este consumo. Función pura. */
export function umbralesAlcanzados(usados: number, incluidos: number): Umbral[] {
  if (incluidos <= 0) return [];
  return UMBRALES.filter((u) => usados * 100 >= incluidos * u);
}

/** Primer día del mes local del instante (AAAA-MM-01), como la vista consumo_mensual. */
export function mesLocal(instante: Date, zona: string): string {
  const { anio, mes } = diaLocal(instante, zona);
  return `${anio}-${String(mes).padStart(2, "0")}-01`;
}

export async function revisarConsumo(
  empresa: { id: string; nombre: string; zona_horaria: string; precio_exceso_eur: number },
  instanteLlamada: Date,
): Promise<Umbral | null> {
  const supabase = createSupabaseAdminClient();
  const mes = mesLocal(instanteLlamada, empresa.zona_horaria);
  const { data: consumo, error } = await supabase
    .from("consumo_mensual")
    .select("minutos_usados, minutos_incluidos")
    .eq("empresa_id", empresa.id)
    .eq("mes", mes)
    .maybeSingle();
  if (error || !consumo) return null;

  const usados = consumo.minutos_usados ?? 0;
  const incluidos = consumo.minutos_incluidos ?? 0;
  const alcanzados = umbralesAlcanzados(usados, incluidos);
  if (alcanzados.length === 0) return null;

  // Reserva los umbrales; solo los que no existían son nuevos.
  const { data: nuevos, error: errAvisos } = await supabase
    .from("avisos_consumo")
    .upsert(
      alcanzados.map((umbral) => ({ empresa_id: empresa.id, mes, umbral, minutos_usados: usados })),
      { onConflict: "empresa_id,mes,umbral", ignoreDuplicates: true },
    )
    .select("umbral");
  if (errAvisos || !nuevos?.length) return null;

  // Si se cruzan los dos a la vez, basta el aviso del 100 %.
  const umbral = Math.max(...nuevos.map((n) => n.umbral)) as Umbral;
  await avisarConsumo(empresa.id, {
    empresa: empresa.nombre,
    umbral,
    usados,
    incluidos,
    precioExcesoEur: Number(empresa.precio_exceso_eur),
    enlace: `${serverEnv().APP_URL}/panel/plan`,
  });
  return umbral;
}
