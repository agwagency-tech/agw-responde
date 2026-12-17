import "server-only";
import { createClient } from "@supabase/supabase-js";
import { serverEnv } from "@/config/env";
import type { Database } from "./database.types";

/**
 * Cliente con la secret key: salta RLS. Úsalo solo en `services` y siempre
 * después de comprobar en la acción que quien llama es admin de AGW.
 */
export function createSupabaseAdminClient() {
  const env = serverEnv();
  if (!env.SUPABASE_SECRET_KEY) {
    throw new Error("Falta SUPABASE_SECRET_KEY en el entorno del servidor.");
  }
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function hayClaveSecreta() {
  return Boolean(serverEnv().SUPABASE_SECRET_KEY);
}
