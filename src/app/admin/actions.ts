"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth/admin";
import { Constants } from "@/lib/supabase/database.types";
import { conectarCalcom, crearEmpresa, invitarUsuario, probarCalcom, vincularAgente } from "@/services/altas";
import type { EstadoFormulario } from "@/components/formulario";

const uuid = z.uuid();

const esquemaEmpresa = z.object({
  nombre: z.string().trim().min(2).max(120),
  sector: z.enum(Constants.public.Enums.sector),
  plan: z.enum(Constants.public.Enums.plan_agw),
  zonaHoraria: z.string().refine((z) => Intl.supportedValuesOf("timeZone").includes(z)),
});

export async function accionCrearEmpresa(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await exigirAdmin();
  const parsed = esquemaEmpresa.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { tipo: "error", texto: "Revisa el nombre, el sector, el plan y la zona horaria." };

  const r = await crearEmpresa(parsed.data);
  if (!r.ok) return { tipo: "error", texto: r.error };
  revalidatePath("/admin");
  redirect(`/admin/empresas/${r.datos.id}`);
}

const esquemaInvitacion = z.object({ empresaId: uuid, email: z.email() });

export async function accionInvitar(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await exigirAdmin();
  const parsed = esquemaInvitacion.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { tipo: "error", texto: "Revisa el email." };

  const r = await invitarUsuario(parsed.data.empresaId, parsed.data.email.toLowerCase());
  if (!r.ok) return { tipo: "error", texto: r.error };
  revalidatePath(`/admin/empresas/${parsed.data.empresaId}`);
  return { tipo: "ok", texto: `Invitación enviada a ${parsed.data.email}.` };
}

const esquemaCalcom = z.object({
  empresaId: uuid,
  apiKey: z.string().trim().min(10).max(200),
  evento: z.string().trim().min(1).max(300),
});

export async function accionConectarCalcom(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await exigirAdmin();
  const parsed = esquemaCalcom.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { tipo: "error", texto: "Revisa la API key y el enlace del evento." };

  const { empresaId, apiKey, evento } = parsed.data;
  const r = await conectarCalcom(empresaId, apiKey, evento);
  if (!r.ok) return { tipo: "error", texto: r.error };
  revalidatePath(`/admin/empresas/${empresaId}`);
  return { tipo: "ok", texto: `Conectado: «${r.datos.titulo}».` };
}

export async function accionProbarCalcom(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await exigirAdmin();
  const parsed = uuid.safeParse(formData.get("empresaId"));
  if (!parsed.success) return { tipo: "error", texto: "Empresa no válida." };

  const r = await probarCalcom(parsed.data);
  revalidatePath(`/admin/empresas/${parsed.data}`);
  return r.ok ? { tipo: "ok", texto: `Conexión correcta: «${r.datos.titulo}».` } : { tipo: "error", texto: r.error };
}

const esquemaAgente = z.object({
  empresaId: uuid,
  // Id del agente de ElevenLabs (agent_…). Vacío = quitar el agente.
  agenteId: z.string().trim().max(100).regex(/^[A-Za-z0-9_-]*$/),
});

export async function accionVincularAgente(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await exigirAdmin();
  const parsed = esquemaAgente.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { tipo: "error", texto: "El ID del agente solo lleva letras, números, guiones y guiones bajos." };

  const { empresaId, agenteId } = parsed.data;
  const r = await vincularAgente(empresaId, agenteId || null);
  if (!r.ok) return { tipo: "error", texto: r.error };
  revalidatePath(`/admin/empresas/${empresaId}`);
  return { tipo: "ok", texto: agenteId ? "Agente asignado." : "Agente quitado." };
}
