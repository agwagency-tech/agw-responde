import { z } from "zod";

/**
 * Cuerpo de las herramientas que el agente de voz llama durante la llamada.
 * `agente_id` y `llamada_id` los rellena la plataforma de voz con variables del
 * sistema, no el modelo; el resto lo rellena el modelo a partir de la conversación.
 */
const agenteId = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const llamadaId = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/).nullish();
const textoCorto = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

export const pedirHuecos = z.object({
  agente_id: agenteId,
  llamada_id: llamadaId,
  /** Día por el que pregunta quien llama (AAAA-MM-DD). Sin día: desde hoy. */
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullish()
    .catch(null),
});

export const pedirReserva = z.object({
  agente_id: agenteId,
  llamada_id: llamadaId,
  /** Inicio exacto, copiado de un hueco devuelto por la herramienta de huecos. */
  inicio: z.iso.datetime({ offset: true }),
  nombre: z.string().trim().min(2).max(120),
  /** Teléfono que dicta quien llama, si lo da. */
  telefono: textoCorto(30),
  /** Número desde el que llama (variable del sistema). */
  telefono_llamante: textoCorto(30),
});

export type PedirHuecos = z.infer<typeof pedirHuecos>;
export type PedirReserva = z.infer<typeof pedirReserva>;
