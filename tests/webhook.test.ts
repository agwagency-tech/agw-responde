import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { verificarFirma, leerEvento, TOLERANCIA_FIRMA_S } = await import("@/services/voice/elevenlabs");
const { clasificarLlamada } = await import("@/services/calls");
const { fueraDeHorario } = await import("@/lib/horario");

const SECRETO = "wsec_prueba";
const AHORA = 1_797_600_000;

function firmar(cuerpo: string, t = AHORA, secreto = SECRETO) {
  const hmac = createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v0=${hmac}`;
}

function evento(extra: Record<string, unknown> = {}, duracion = 95) {
  return {
    type: "post_call_transcription",
    event_timestamp: AHORA,
    data: {
      agent_id: "agent_fisio",
      conversation_id: "conv_123",
      status: "done",
      transcript: [
        { role: "agent", message: "Fisioterapia Llevant, ¿en qué puedo ayudarle?" },
        { role: "user", message: "Quería cita el martes por la tarde." },
        { role: "agent", message: null },
      ],
      metadata: { start_time_unix_secs: AHORA - 120, call_duration_secs: duracion, phone_call: { external_number: "+34600111222" } },
      analysis: {
        transcript_summary: "Pide primera visita el martes por la tarde.",
        call_successful: "success",
        data_collection_results: {
          nombre: { value: "Laura Pons" },
          telefono: { value: null },
          motivo: { value: "primera visita" },
          quiere_cita: { value: "sí" },
          ...extra,
        },
      },
    },
  };
}

describe("verificarFirma", () => {
  const cuerpo = JSON.stringify(evento());

  it("acepta una firma correcta", () => {
    expect(verificarFirma(cuerpo, firmar(cuerpo), SECRETO, AHORA)).toBe(true);
  });

  it("rechaza firma con otro secreto, cuerpo alterado o sin cabecera", () => {
    expect(verificarFirma(cuerpo, firmar(cuerpo, AHORA, "otro"), SECRETO, AHORA)).toBe(false);
    expect(verificarFirma(cuerpo + " ", firmar(cuerpo), SECRETO, AHORA)).toBe(false);
    expect(verificarFirma(cuerpo, null, SECRETO, AHORA)).toBe(false);
    expect(verificarFirma(cuerpo, "basura", SECRETO, AHORA)).toBe(false);
  });

  it("rechaza una firma caducada", () => {
    const viejo = AHORA - TOLERANCIA_FIRMA_S - 1;
    expect(verificarFirma(cuerpo, firmar(cuerpo, viejo), SECRETO, AHORA)).toBe(false);
  });
});

describe("leerEvento", () => {
  it("normaliza una llamada", () => {
    const r = leerEvento(evento());
    expect(r.tipo).toBe("llamada");
    if (r.tipo !== "llamada") return;
    const l = r.llamada;
    expect(l.callId).toBe("conv_123");
    expect(l.agenteId).toBe("agent_fisio");
    expect(l.duracionS).toBe(95);
    expect(l.inicio.toISOString()).toBe(new Date((AHORA - 120) * 1000).toISOString());
    expect(l.telefonoLlamante).toBe("+34600111222");
    expect(l.datos).toMatchObject({ nombre: "Laura Pons", telefono: null, motivo: "primera visita", quiereCita: true });
    expect(l.transcripcion).toBe("Agente: Fisioterapia Llevant, ¿en qué puedo ayudarle?\nCliente: Quería cita el martes por la tarde.");
  });

  it("lee los campos indexados por id (aitem_…) por su nombre y prefiere el resumen en español", () => {
    const e = evento();
    e.data.analysis.data_collection_results = {
      aitem_1: { name: "nombre", value: "Alejandro Amengual" },
      aitem_2: { name: "telefono", value: "622141703" },
      aitem_3: { name: "quiere_cita", value: "True" },
      aitem_4: { name: "resumen", value: "Pide cita de valoración el lunes a las 19:00." },
    } as never;
    const r = leerEvento(e);
    if (r.tipo !== "llamada") throw new Error("esperaba llamada");
    expect(r.llamada.datos).toMatchObject({ nombre: "Alejandro Amengual", telefono: "622141703", quiereCita: true });
    expect(r.llamada.resumen).toBe("Pide cita de valoración el lunes a las 19:00.");
  });

  it("no guarda la transcripción en el payload del evento", () => {
    const r = leerEvento(evento());
    if (r.tipo !== "llamada") throw new Error("esperaba llamada");
    const texto = JSON.stringify(r.payloadGuardado);
    expect(texto).not.toContain("Quería cita");
    expect(texto).not.toContain("transcript_summary");
  });

  it("ignora otros tipos y marca como inválido lo que no encaja", () => {
    expect(leerEvento({ type: "post_call_audio", data: {} })).toEqual({ tipo: "ignorado", motivo: "post_call_audio" });
    expect(leerEvento({ type: "post_call_transcription", data: { agent_id: "x" } })).toEqual({ tipo: "invalido" });
    expect(leerEvento("hola")).toEqual({ tipo: "invalido" });
  });
});

describe("clasificarLlamada", () => {
  const empresa = { horario: { "lun-vie": [["09:00", "14:00"], ["16:00", "20:00"]] }, zona_horaria: "Europe/Madrid" };
  const leer = (e: unknown) => {
    const r = leerEvento(e);
    if (r.tipo !== "llamada") throw new Error("esperaba llamada");
    return r.llamada;
  };

  it("con nombre o teléfono es lead", () => {
    expect(clasificarLlamada(leer(evento()), empresa)).toMatchObject({ resultado: "lead", crearLead: true });
  });

  it("sin datos: info si dura, colgada si es corta", () => {
    const sinDatos = { nombre: { value: null } };
    expect(clasificarLlamada(leer(evento(sinDatos, 60)), empresa).resultado).toBe("info");
    expect(clasificarLlamada(leer(evento(sinDatos, 8)), empresa)).toMatchObject({ resultado: "colgada", crearLead: false });
  });
});

describe("fueraDeHorario", () => {
  const horario = { "lun-vie": [["09:00", "14:00"], ["16:00", "20:00"]], sab: [["10:00", "13:00"]] };
  const zona = "Europe/Madrid";
  // Viernes 18-dic-2026 (UTC+1 en invierno).
  it("dentro y fuera de los tramos", () => {
    expect(fueraDeHorario(horario, new Date("2026-12-18T10:00:00Z"), zona)).toBe(false); // 11:00
    expect(fueraDeHorario(horario, new Date("2026-12-18T13:30:00Z"), zona)).toBe(true); // 14:30, mediodía
    expect(fueraDeHorario(horario, new Date("2026-12-18T19:00:00Z"), zona)).toBe(true); // 20:00 en punto
  });
  it("fin de semana y horario vacío", () => {
    expect(fueraDeHorario(horario, new Date("2026-12-19T10:00:00Z"), zona)).toBe(false); // sábado 11:00
    expect(fueraDeHorario(horario, new Date("2026-12-20T10:00:00Z"), zona)).toBe(true); // domingo
    expect(fueraDeHorario({}, new Date(), zona)).toBeNull();
  });
});
