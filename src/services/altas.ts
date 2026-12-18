import "server-only";
import { serverEnv } from "@/config/env";
import { MINUTOS_POR_PLAN, PRECIO_EXCESO_EUR } from "@/lib/planes";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { comprobarCalcom, leerReferenciaEvento, resolverSlug } from "./calcom";

/**
 * Altas desde el panel de AGW: empresas, usuarios y conexión con Cal.com.
 * Usan la secret key (saltan RLS): la acción que llama debe haber pasado exigirAdmin().
 */

type Enums = Database["public"]["Enums"];
type Resultado<T = undefined> = { ok: true; datos: T } | { ok: false; error: string };

export async function crearEmpresa(datos: {
  nombre: string;
  sector: Enums["sector"];
  plan: Enums["plan_agw"];
  zonaHoraria: string;
}): Promise<Resultado<{ id: string }>> {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("empresas")
    .insert({
      nombre: datos.nombre,
      sector: datos.sector,
      plan: datos.plan,
      zona_horaria: datos.zonaHoraria,
      minutos_incluidos: MINUTOS_POR_PLAN[datos.plan],
      precio_exceso_eur: PRECIO_EXCESO_EUR,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: "No se pudo crear la empresa." };
  return { ok: true, datos: { id: data.id } };
}

/** Invita por email y enlaza al usuario como owner. El enlace del email lleva a /auth/confirmar. */
export async function invitarUsuario(empresaId: string, email: string): Promise<Resultado> {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, {
    // La plantilla "Invite user" de Supabase usa {{ .RedirectTo }}/auth/confirmar?token_hash=…
    redirectTo: serverEnv().APP_URL,
  });
  if (error) {
    if (error.status === 422 || /already/i.test(error.message)) {
      return { ok: false, error: "Ese email ya tiene usuario. Enlázalo a mano o usa otro email." };
    }
    if (error.status === 429) return { ok: false, error: "Límite de emails de Supabase alcanzado. Prueba en una hora." };
    // Solo en el log del servidor: código y mensaje de Supabase (sin datos del usuario).
    console.error("[altas] invitación fallida", error.status, error.code, error.message);
    return { ok: false, error: "Supabase no pudo enviar la invitación. Revisa el SMTP (remitente y dominio verificado) en Supabase." };
  }

  const { error: errEnlace } = await supabase
    .from("usuarios_empresa")
    .insert({ user_id: data.user.id, empresa_id: empresaId, rol: "owner" });
  if (errEnlace) return { ok: false, error: "Invitación enviada, pero no se pudo enlazar a la empresa." };
  return { ok: true, datos: undefined };
}

export async function listarUsuarios(empresaId: string) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("usuarios_empresa").select("user_id, rol, creado_en").eq("empresa_id", empresaId);
  if (error) return { usuarios: [], error };
  const usuarios = await Promise.all(
    data.map(async (u) => {
      const { data: au } = await supabase.auth.admin.getUserById(u.user_id);
      return {
        id: u.user_id,
        rol: u.rol,
        email: au.user?.email ?? "(desconocido)",
        pendiente: !au.user?.last_sign_in_at,
      };
    }),
  );
  return { usuarios, error: null };
}

/** `evento`: enlace de reserva (cal.com/usuario/slug), slug o id numérico. */
export async function conectarCalcom(empresaId: string, apiKey: string, evento: string): Promise<Resultado<{ titulo: string }>> {
  const ref = leerReferenciaEvento(evento);
  if (!ref) return { ok: false, error: "No reconozco ese enlace. Pega el enlace de reserva, p. ej. cal.com/usuario/consulta." };
  let eventTypeId: number;
  if ("id" in ref) {
    eventTypeId = ref.id;
  } else {
    const r = await resolverSlug(apiKey, ref.slug);
    if (!r.ok) return r;
    eventTypeId = r.id;
  }

  const prueba = await comprobarCalcom(apiKey, eventTypeId);
  if (!prueba.ok) return prueba;

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.rpc("calcom_guardar_clave", { p_empresa: empresaId, p_clave: apiKey });
  if (error) return { ok: false, error: "No se pudo guardar la API key." };
  const { error: errEmpresa } = await supabase.from("empresas").update({ calcom_event_type_id: eventTypeId }).eq("id", empresaId);
  if (errEmpresa) return { ok: false, error: "Key guardada, pero no se pudo guardar el tipo de evento." };
  return { ok: true, datos: { titulo: prueba.evento.titulo } };
}

/** Vuelve a comprobar la conexión con la key guardada y deja el resultado en integraciones_calcom. */
export async function probarCalcom(empresaId: string): Promise<Resultado<{ titulo: string }>> {
  const supabase = createSupabaseAdminClient();
  const [{ data: clave }, { data: empresa }] = await Promise.all([
    supabase.rpc("calcom_leer_clave", { p_empresa: empresaId }),
    supabase.from("empresas").select("calcom_event_type_id").eq("id", empresaId).maybeSingle(),
  ]);
  if (!clave || !empresa?.calcom_event_type_id) return { ok: false, error: "Esta empresa no tiene Cal.com conectado." };

  const prueba = await comprobarCalcom(clave, empresa.calcom_event_type_id);
  await supabase
    .from("integraciones_calcom")
    .update({ estado: prueba.ok ? "ok" : "error", ultimo_error: prueba.ok ? null : prueba.error, comprobado_en: new Date().toISOString() })
    .eq("empresa_id", empresaId);
  return prueba.ok ? { ok: true, datos: { titulo: prueba.evento.titulo } } : prueba;
}

export async function estadoCalcom(empresaId: string) {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from("integraciones_calcom")
    .select("estado, ultimo_error, comprobado_en")
    .eq("empresa_id", empresaId)
    .maybeSingle();
  return data;
}

/** Asigna (o quita, con null) el agente de voz de la empresa. Con él se deduce la empresa en el webhook. */
export async function vincularAgente(empresaId: string, agenteId: string | null): Promise<Resultado> {
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("empresas").update({ voice_agent_id: agenteId }).eq("id", empresaId);
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Ese agente ya está asignado a otra empresa." };
    return { ok: false, error: "No se pudo guardar el agente." };
  }
  return { ok: true, datos: undefined };
}
