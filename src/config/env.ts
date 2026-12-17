import { z } from "zod";

/**
 * Variables de entorno de servidor. Se validan una vez, la primera vez que
 * se piden, para que `next build` en CI no exija secretos.
 * Las de voz, Cal.com, email y la secret key son opcionales hasta que exista el núcleo de voz.
 */
const serverSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  // Secret key de Supabase (sb_secret_…, antes "service role"). Salta RLS:
  // solo en el servidor, para altas desde /admin y la ingesta de llamadas.
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  // URL pública del portal: destino de los enlaces de invitación.
  APP_URL: z.url().default("http://localhost:3000"),
  ELEVENLABS_API_KEY: z.string().min(1).optional(),
  ELEVENLABS_WEBHOOK_SECRET: z.string().min(1).optional(),
  VOICE_TOOLS_SECRET: z.string().min(32).optional(),
  CALCOM_API_KEY: z.string().min(1).optional(),
  NOTIFY_EMAIL_API_KEY: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverSchema.safeParse(source);
  if (!result.success) {
    const campos = result.error.issues.map((i) => i.path.join(".")).join(", ");
    // Solo nombres de variables: nunca sus valores.
    throw new Error(`Variables de entorno no válidas o ausentes: ${campos}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
