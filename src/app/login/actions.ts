"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { obtenerSesion, rutaDeInicio } from "@/lib/auth/sesion";

const credenciales = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type EstadoLogin = { error: string | null };

export async function iniciarSesion(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const parsed = credenciales.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Revisa el email y la contraseña." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Mismo mensaje para email inexistente y contraseña mala.
  if (error) return { error: "Email o contraseña incorrectos." };

  redirect(rutaDeInicio(await obtenerSesion()));
}

export async function cerrarSesion() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
