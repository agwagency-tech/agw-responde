import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { elegirHuecos, isoLocal, rangoBusqueda, telefonoE164, textoHueco } = await import("@/services/agenda");
const { buscarHuecos, crearReserva, EMAIL_SIN_EMAIL } = await import("@/services/calcom");
const { pedirHuecos, pedirReserva } = await import("@/lib/validation/herramientas");
const { secretoValido } = await import("@/lib/auth/secreto");

const ZONA = "Europe/Madrid";

function respuesta(status: number, cuerpo: unknown = {}) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("textos para el agente", () => {
  it("dice el hueco en español y en la hora de la empresa", () => {
    expect(textoHueco(new Date("2026-12-22T09:00:00Z"), ZONA)).toBe("martes 22 de diciembre a las 10:00");
  });

  it("da el inicio con el desfase de la zona, también en horario de verano", () => {
    expect(isoLocal(new Date("2026-12-22T09:00:00Z"), ZONA)).toBe("2026-12-22T10:00:00+01:00");
    expect(isoLocal(new Date("2027-07-01T08:30:00Z"), ZONA)).toBe("2027-07-01T10:30:00+02:00");
  });
});

describe("rangoBusqueda", () => {
  const ahora = new Date("2026-12-19T15:30:00Z"); // sábado 16:30 en Madrid

  it("sin fecha busca desde ahora hasta dentro de tres días", () => {
    const r = rangoBusqueda(null, ahora, ZONA);
    expect(r.desde).toEqual(ahora);
    expect(r.hasta.toISOString()).toBe("2026-12-21T23:00:00.000Z");
  });

  it("con una fecha futura empieza ese día a medianoche local", () => {
    const r = rangoBusqueda("2026-12-28", ahora, ZONA);
    expect(r.desde.toISOString()).toBe("2026-12-27T23:00:00.000Z");
    expect(r.hasta.toISOString()).toBe("2026-12-30T23:00:00.000Z");
  });

  it("una fecha pasada se trata como hoy", () => {
    expect(rangoBusqueda("2026-12-01", ahora, ZONA).desde).toEqual(ahora);
  });
});

describe("elegirHuecos", () => {
  it("descarta los pasados y deja como mucho 3 por día y 6 en total", () => {
    const ahora = new Date("2026-12-22T08:00:00Z");
    const horas = (dia: number) =>
      [8, 9, 10, 11, 12].map((h) => new Date(Date.UTC(2026, 11, dia, h - 1)));
    const elegidos = elegirHuecos([new Date("2026-12-21T09:00:00Z"), ...horas(22), ...horas(23), ...horas(24)], ahora, ZONA);
    expect(elegidos).toHaveLength(6);
    expect(elegidos[0].toISOString()).toBe("2026-12-22T09:00:00.000Z");
    expect(elegidos.filter((d) => d.getUTCDate() === 22)).toHaveLength(3);
  });
});

describe("telefonoE164", () => {
  it("normaliza móviles españoles y deja pasar internacionales", () => {
    expect(telefonoE164("622 14 17 03")).toBe("+34622141703");
    expect(telefonoE164("+44 20 7946 0958")).toBe("+442079460958");
    expect(telefonoE164("0049301234567")).toBe("+49301234567");
  });
  it("descarta lo que no es un teléfono", () => {
    expect(telefonoE164("seis dos dos")).toBeNull();
    expect(telefonoE164("12345")).toBeNull();
    expect(telefonoE164(null)).toBeNull();
  });
});

describe("validación de las herramientas", () => {
  it("acepta el pedido de huecos sin fecha e ignora una fecha mal escrita", () => {
    expect(pedirHuecos.parse({ agente_id: "agent_1" }).fecha).toBeUndefined();
    expect(pedirHuecos.parse({ agente_id: "agent_1", fecha: "el lunes" }).fecha).toBeNull();
  });
  it("exige agente, inicio con zona y nombre para reservar", () => {
    expect(pedirReserva.safeParse({ agente_id: "agent_1", inicio: "2026-12-22T10:00:00+01:00", nombre: "Ana" }).success).toBe(true);
    expect(pedirReserva.safeParse({ agente_id: "agent_1", inicio: "2026-12-22 10:00", nombre: "Ana" }).success).toBe(false);
    expect(pedirReserva.safeParse({ agente_id: "../x", inicio: "2026-12-22T10:00:00+01:00", nombre: "Ana" }).success).toBe(false);
  });
});

describe("secretoValido", () => {
  it("solo acepta el secreto exacto", () => {
    expect(secretoValido("abc", "abc")).toBe(true);
    expect(secretoValido("abd", "abc")).toBe(false);
    expect(secretoValido(null, "abc")).toBe(false);
  });
});

describe("Cal.com: huecos y reservas", () => {
  it("lee los huecos en los dos formatos que documenta Cal.com", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      respuesta(200, { data: { "2026-12-23": [{ start: "2026-12-23T10:00:00.000+01:00" }], "2026-12-22": ["2026-12-22T09:00:00.000Z"] } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const r = await buscarHuecos("k", 7, new Date("2026-12-22T00:00:00Z"), new Date("2026-12-24T00:00:00Z"));
    expect(r).toEqual({ ok: true, inicios: [new Date("2026-12-22T09:00:00Z"), new Date("2026-12-23T09:00:00Z")] });
    expect(fetchMock.mock.calls[0][1].headers["cal-api-version"]).toBe("2024-09-04");
    expect(String(fetchMock.mock.calls[0][0])).toContain("eventTypeId=7");
  });

  it("una reserva sin uid no cuenta como reserva", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(respuesta(201, { data: { start: "x" } })));
    const r = await crearReserva("k", datos());
    expect(r.ok).toBe(false);
  });

  it("devuelve uid, inicio y fin de la reserva", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respuesta(201, { data: { uid: "bk_1", start: "2026-12-22T09:00:00Z", end: "2026-12-22T09:30:00Z" } }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await crearReserva("k", datos());
    expect(r).toEqual({ ok: true, uid: "bk_1", inicio: new Date("2026-12-22T09:00:00Z"), fin: new Date("2026-12-22T09:30:00Z") });
    const cuerpo = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(cuerpo.attendee).toEqual({ name: "Ana", timeZone: ZONA, language: "es", phoneNumber: "+34622141703" });
    expect(cuerpo.attendee.email).toBeUndefined();
  });

  it("si Cal.com exige email, reintenta una vez con la dirección de relleno", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respuesta(400, { error: { message: "attendee.email must be an email" } }))
      .mockResolvedValueOnce(respuesta(201, { data: { uid: "bk_2", start: "2026-12-22T09:00:00Z", end: "2026-12-22T09:30:00Z" } }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await crearReserva("k", datos());
    expect(r.ok).toBe(true);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).attendee.email).toBe(EMAIL_SIN_EMAIL);
  });

  it("marca como ocupado un hueco que ya no está libre", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(respuesta(400, { error: { message: "User either already has booking at this time or is not available" } })));
    const r = await crearReserva("k", datos());
    expect(r).toMatchObject({ ok: false, ocupado: true });
  });
});

function datos() {
  return {
    eventTypeId: 7,
    inicio: new Date("2026-12-22T09:00:00Z"),
    nombre: "Ana",
    telefono: "+34622141703",
    zonaHoraria: ZONA,
    llamadaId: "conv_1",
  };
}
