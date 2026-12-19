import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { mesLocal, umbralesAlcanzados } = await import("@/services/consumo");
const { componerAvisoConsumo } = await import("@/services/notify");

describe("umbralesAlcanzados", () => {
  it("no avisa por debajo del 80 %", () => {
    expect(umbralesAlcanzados(239, 300)).toEqual([]);
  });
  it("avisa al 80 % justo", () => {
    expect(umbralesAlcanzados(240, 300)).toEqual([80]);
  });
  it("al 100 % ya se han cruzado los dos umbrales", () => {
    expect(umbralesAlcanzados(300, 300)).toEqual([80, 100]);
    expect(umbralesAlcanzados(412, 300)).toEqual([80, 100]);
  });
  it("sin minutos incluidos no avisa", () => {
    expect(umbralesAlcanzados(50, 0)).toEqual([]);
  });
});

describe("mesLocal", () => {
  it("una llamada a las 23:30 UTC del 31 de diciembre ya cuenta en enero en Madrid", () => {
    expect(mesLocal(new Date("2026-12-31T23:30:00Z"), "Europe/Madrid")).toBe("2027-01-01");
  });
});

describe("componerAvisoConsumo", () => {
  const base = { empresa: "Taller Sol", usados: 240, incluidos: 300, precioExcesoEur: 0.25, enlace: "https://agwresponde.com/panel/plan" };
  it("el del 80 % dice cuánto lleva y el precio del minuto extra", () => {
    const a = componerAvisoConsumo({ ...base, umbral: 80 });
    expect(a.asunto).toBe("Llevas el 80 % de los minutos de tu plan (240 de 300)");
    expect(a.texto).toMatch(/0,25\s€/u);
  });
  it("el del 100 % deja claro que se sigue atendiendo", () => {
    const a = componerAvisoConsumo({ ...base, umbral: 100, usados: 300 });
    expect(a.asunto).toBe("Has usado todos los minutos de tu plan (300 de 300)");
    expect(a.texto).toContain("Sigue atendiendo todas las llamadas");
    expect(a.html).toContain('href="https://agwresponde.com/panel/plan"');
  });
});
