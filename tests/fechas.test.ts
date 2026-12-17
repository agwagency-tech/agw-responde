import { describe, expect, it } from "vitest";
import { diaLocal, diaSemana, inicioDelDia, leerDia, lunesDeLaSemana, sumarMeses } from "@/lib/fechas";
import { duracion } from "@/lib/formato";

const MADRID = "Europe/Madrid";

describe("fechas en la zona de la empresa", () => {
  it("las 00:00 de Madrid en invierno son las 23:00 UTC del día anterior", () => {
    expect(inicioDelDia({ anio: 2026, mes: 12, dia: 17 }, MADRID).toISOString()).toBe("2026-12-16T23:00:00.000Z");
  });

  it("en verano el desfase es de dos horas", () => {
    expect(inicioDelDia({ anio: 2026, mes: 7, dia: 1 }, MADRID).toISOString()).toBe("2026-06-30T22:00:00.000Z");
  });

  it("el día del cambio de hora de marzo empieza a medianoche local", () => {
    expect(inicioDelDia({ anio: 2026, mes: 3, dia: 29 }, MADRID).toISOString()).toBe("2026-03-28T23:00:00.000Z");
  });

  it("una llamada a las 23:30 UTC ya es el día siguiente en Madrid", () => {
    expect(diaLocal(new Date("2026-12-17T23:30:00Z"), MADRID)).toEqual({ anio: 2026, mes: 12, dia: 18 });
  });

  it("la semana empieza en lunes", () => {
    expect(diaSemana({ anio: 2026, mes: 12, dia: 21 })).toBe(0);
    expect(lunesDeLaSemana({ anio: 2026, mes: 12, dia: 17 })).toEqual({ anio: 2026, mes: 12, dia: 14 });
  });

  it("sumar meses cruza de año", () => {
    expect(sumarMeses({ anio: 2026, mes: 12, dia: 17 }, 1)).toEqual({ anio: 2027, mes: 1, dia: 1 });
  });

  it("rechaza fechas imposibles", () => {
    expect(leerDia("2026-02-30")).toBeNull();
    expect(leerDia("hola")).toBeNull();
    expect(leerDia("2026-02-28")).toEqual({ anio: 2026, mes: 2, dia: 28 });
  });

  it("formatea la duración en minutos y segundos", () => {
    expect(duracion(125)).toBe("2:05");
  });
});
