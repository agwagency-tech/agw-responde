import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type EmpresaResumen = Pick<Tables<"empresas">, "id" | "nombre" | "sector" | "plan" | "zona_horaria">;

export type Sesion =
  | { tipo: "anonimo" }
  | { tipo: "admin"; userId: string; email: string | null }
  | { tipo: "cliente"; userId: string; email: string | null; empresa: EmpresaResumen }
  | { tipo: "sin_empresa"; userId: string; email: string | null };

/**
 * Quién es el usuario y a qué empresa pertenece. La empresa sale de
 * usuarios_empresa (RLS), nunca de la URL ni de un parámetro.
 */
export async function obtenerSesion(): Promise<Sesion> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { tipo: "anonimo" };
  const email = typeof data.claims.email === "string" ? data.claims.email : null;

  const { data: admin } = await supabase.from("agw_admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (admin) return { tipo: "admin", userId, email };

  const { data: vinculo } = await supabase
    .from("usuarios_empresa")
    .select("empresa_id, empresas (id, nombre, sector, plan, zona_horaria)")
    .eq("user_id", userId)
    .order("creado_en")
    .limit(1)
    .maybeSingle();

  if (!vinculo?.empresas) return { tipo: "sin_empresa", userId, email };
  return { tipo: "cliente", userId, email, empresa: vinculo.empresas };
}

/** Ruta de inicio según el tipo de usuario. */
export function rutaDeInicio(sesion: Sesion): string {
  switch (sesion.tipo) {
    case "admin":
      return "/admin";
    case "cliente":
      return "/panel";
    case "sin_empresa":
      return "/login?error=sin_empresa";
    default:
      return "/login";
  }
}
