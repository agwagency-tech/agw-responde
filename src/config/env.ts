import { z } from "zod";

/**
 * Variables de entorno de servidor. Se validan una vez, la primera vez que
 * se piden, para que `next build` en CI no exija secretos.
 * Las de voz, Cal.com, email y service role son opcionales hasta que exista el núcleo de voz.
 */
const serverSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  // Solo para el servidor (ingesta de llamadas, altas). El portal v0 no la usa.
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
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
