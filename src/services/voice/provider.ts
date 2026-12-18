/**
 * Tipos comunes de voz, independientes del proveedor. El resto de la app solo
 * conoce estos tipos; cada proveedor (hoy ElevenLabs) tiene su adaptador.
 */

/** Datos que el agente extrae de la conversación. Sin datos de salud. */
export type DatosRecogidos = {
  nombre: string | null;
  telefono: string | null;
  motivo: string | null;
  quiereCita: boolean | null;
  fechaPreferida: string | null;
  idioma: string | null;
};

/** Una llamada terminada, ya normalizada. */
export type LlamadaTerminada = {
  proveedor: "elevenlabs";
  /** Id de la conversación en el proveedor: clave de idempotencia. */
  callId: string;
  /** Id del agente del proveedor: con él se deduce la empresa. */
  agenteId: string;
  inicio: Date;
  duracionS: number;
  telefonoLlamante: string | null;
  resumen: string | null;
  /** Transcripción en texto plano; se guarda solo si la empresa la tiene activada. */
  transcripcion: string | null;
  datos: DatosRecogidos;
};
