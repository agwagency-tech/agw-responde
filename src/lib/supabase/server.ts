import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { serverEnv } from "@/config/env";
import type { Database } from "./database.types";

/**
 * Cliente de Supabase con la sesión del usuario (cookies). Todo lo que lee
 * pasa por RLS: solo ve su empresa, o todas si es admin de AGW.
 */
export async function createSupabaseServerClient() {
  // cookies() primero: marca la ruta como dinámica antes de leer el entorno,
  // así `next build` no intenta prerenderizar páginas privadas.
  const cookieStore = await cookies();
  const env = serverEnv();
  return createServerClient<Database>(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Llamado desde un Server Component: el proxy ya refresca la sesión.
        }
      },
    },
  });
}

export type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;
