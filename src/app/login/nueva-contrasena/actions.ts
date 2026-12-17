"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { obtenerSesion, rutaDeInicio } from "@/lib/auth/sesion";
import type { EstadoFormulario } from "@/components/formulario";

const esquema = z
  .object({ password: z.string().min(10).max(72), repetir: z.string() })
  .refine((d) => d.password === d.repetir);

export async function guardarContrasena(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const parsed = esquema.safeParse({ password: formData.get("password"), repetir: formData.get("repetir") });
  if (!parsed.success) return { tipo: "error", texto: "Usa al menos 10 caracteres y escribe la misma contraseña dos veces." };

  const sesion = await obtenerSesion();
  if (sesion.tipo === "anonimo") redirect("/login?error=enlace");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { tipo: "error", texto: "No se pudo guardar la contraseña. Prueba otra distinta." };

  redirect(rutaDeInicio(sesion));
}
