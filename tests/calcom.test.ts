import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { comprobarCalcom } = await import("@/services/calcom");

function respuesta(status: number, cuerpo: unknown = {}) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("comprobarCalcom", () => {
  it("acepta una key válida y devuelve el tipo de evento", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respuesta(200, { data: { id: 1 } }))
      .mockResolvedValueOnce(respuesta(200, { data: { id: 42, title: "Valoración", lengthInMinutes: 30 } }));
    vi.stubGlobal("fetch", fetchMock);

    const r = await comprobarCalcom("cal_live_x", 42);
    expect(r).toEqual({ ok: true, evento: { id: 42, titulo: "Valoración", duracionMin: 30 } });
    expect(fetchMock.mock.calls[1][1].headers["cal-api-version"]).toBe("2024-06-14");
  });

  it("rechaza una key inválida sin consultar el evento", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(respuesta(401));
    vi.stubGlobal("fetch", fetchMock);
    const r = await comprobarCalcom("mala", 42);
    expect(r).toEqual({ ok: false, error: "Cal.com rechaza la API key." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("avisa si el tipo de evento no existe", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(respuesta(200)).mockResolvedValueOnce(respuesta(404)));
    const r = await comprobarCalcom("cal_live_x", 7);
    expect(r.ok).toBe(false);
  });

  it("no filtra la key en el error de red", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("cal_live_secreta")));
    const r = await comprobarCalcom("cal_live_secreta", 7);
    expect(JSON.stringify(r)).not.toContain("cal_live_secreta");
  });
});

const { leerReferenciaEvento, resolverSlug } = await import("@/services/calcom");

describe("leerReferenciaEvento", () => {
  it.each([
    ["cal.com/alvaro-garvi-p9tdvn/consulta-de-evaluacion", { slug: "consulta-de-evaluacion" }],
    ["https://cal.com/alvaro-garvi-p9tdvn/consulta-de-evaluacion?month=2026-12", { slug: "consulta-de-evaluacion" }],
    ["https://cal.com/alvaro-garvi-p9tdvn/consulta-de-evaluacion/", { slug: "consulta-de-evaluacion" }],
    ["consulta-de-evaluacion", { slug: "consulta-de-evaluacion" }],
    ["123456", { id: 123456 }],
    ["https://app.cal.com/event-types/123456?tabName=setup", { id: 123456 }],
  ])("%s", (entrada, esperado) => {
    expect(leerReferenciaEvento(entrada)).toEqual(esperado);
  });

  it("rechaza texto que no es un enlace", () => {
    expect(leerReferenciaEvento("cal.com")).toBeNull();
    expect(leerReferenciaEvento("hola mundo")).toBeNull();
  });
});

describe("resolverSlug", () => {
  it("encuentra el id por slug y lista los disponibles si no existe", async () => {
    const lista = { data: [{ id: 11, slug: "consulta-de-evaluacion" }, { id: 12, slug: "valoracion" }] };
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => respuesta(200, lista)));
    expect(await resolverSlug("k", "valoracion")).toEqual({ ok: true, id: 12 });
    const r = await resolverSlug("k", "otra");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("consulta-de-evaluacion");
  });
});
