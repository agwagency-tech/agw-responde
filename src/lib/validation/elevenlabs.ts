import { z } from "zod";

/**
 * Evento `post_call_transcription` de ElevenLabs Agents (webhook post-call).
 * Solo se validan los campos que usamos; el resto se ignora.
 * Formato: https://elevenlabs.io/docs/agents-platform/workflows/post-call-webhooks
 */

// La clave puede ser el nombre del campo o un id generado (aitem_…); en ese caso el nombre va en `name`.
const resultadoDato = z.object({ name: z.string().nullish(), value: z.unknown().optional() }).loose();

const turno = z
  .object({
    role: z.string(),
    message: z.string().nullish(),
  })
  .loose();

export const eventoPostLlamada = z.object({
  type: z.literal("post_call_transcription"),
  event_timestamp: z.number().optional(),
  data: z
    .object({
      agent_id: z.string().min(1),
      conversation_id: z.string().min(1),
      status: z.string().optional(),
      transcript: z.array(turno).nullish(),
      metadata: z
        .object({
          start_time_unix_secs: z.number(),
          call_duration_secs: z.number().nonnegative(),
          phone_call: z.object({ external_number: z.string().nullish() }).loose().nullish(),
        })
        .loose(),
      analysis: z
        .object({
          transcript_summary: z.string().nullish(),
          call_successful: z.string().nullish(),
          data_collection_results: z.record(z.string(), resultadoDato).nullish(),
        })
        .loose()
        .nullish(),
      conversation_initiation_client_data: z
        .object({ dynamic_variables: z.record(z.string(), z.unknown()).nullish() })
        .loose()
        .nullish(),
    })
    .loose(),
});

export type EventoPostLlamada = z.infer<typeof eventoPostLlamada>;

/** Solo el tipo, para ignorar sin error los eventos que no procesamos (audio, fallos de inicio). */
export const tipoEvento = z.object({ type: z.string() }).loose();
