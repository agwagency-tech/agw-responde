import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { componerAviso } = await import("@/services/notify");

const base = {
  empresa: "Inmobiliaria Sol",
  sector: "inmobiliaria" as const,
  nombre: "Ana Pons",
  telefono: "622141703",
  motivo: "Quiere vender un piso en Palma",
  cita: null,
  fueraDeHorario: true,
  enlace: "https://agwresponde.com/panel/llamadas/abc",
};

describe("componerAviso", () => {
  it("un lead lleva nombre, teléfono, motivo y el enlace a la llamada", () => {
    const a = componerAviso(base);
    expect(a.asunto).toBe("Nuevo contacto: Ana Pons");
    expect(a.texto).toContain("Teléfono: 622141703");
    expect(a.texto).toContain("Motivo: Quiere vender un piso en Palma");
    expect(a.texto).toContain("Cuándo llamó: Fuera de horario");
    expect(a.html).toContain('href="https://agwresponde.com/panel/llamadas/abc"');
  });

  it("una cita lo dice en el asunto", () => {
    const a = componerAviso({ ...base, cita: "martes 22 de diciembre a las 10:00" });
    expect(a.asunto).toBe("Nueva cita: Ana Pons, martes 22 de diciembre a las 10:00");
  });

  it("en fisio no envía el motivo, que puede llevar datos de salud", () => {
    const a = componerAviso({ ...base, sector: "fisio", motivo: "dolor en el gemelo" });
    expect(a.texto).not.toContain("gemelo");
    expect(a.html).not.toContain("gemelo");
  });

  it("escapa el HTML de lo que dicta quien llama", () => {
    const a = componerAviso({ ...base, nombre: "<script>x</script>" });
    expect(a.html).not.toContain("<script>x");
    expect(a.html).toContain("&lt;script&gt;");
  });
});
