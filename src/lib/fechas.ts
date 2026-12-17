/**
 * Fechas en la zona horaria de la empresa. Postgres guarda instantes (UTC);
 * el portal muestra y agrupa por días y meses locales de la empresa.
 */

export type DiaLocal = { anio: number; mes: number; dia: number }; // mes 1-12

function partes(instante: Date, zona: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(fmt.formatToParts(instante).map((x) => [x.type, x.value]));
  return {
    anio: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour),
    minuto: Number(p.minute),
    segundo: Number(p.second),
  };
}

/** Día local (en la zona dada) de un instante. */
export function diaLocal(instante: Date, zona: string): DiaLocal {
  const { anio, mes, dia } = partes(instante, zona);
  return { anio, mes, dia };
}

/** Instante UTC que corresponde a las 00:00 del día local dado en la zona. */
export function inicioDelDia({ anio, mes, dia }: DiaLocal, zona: string): Date {
  const supuesto = Date.UTC(anio, mes - 1, dia);
  // Desfase de la zona en ese momento; se corrige dos veces por los cambios de hora.
  let t = supuesto;
  for (let i = 0; i < 2; i++) {
    const p = partes(new Date(t), zona);
    const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo);
    t = supuesto - (comoUtc - t);
  }
  return new Date(t);
}

export function sumarDias({ anio, mes, dia }: DiaLocal, n: number): DiaLocal {
  const d = new Date(Date.UTC(anio, mes - 1, dia + n));
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
}

export function sumarMeses({ anio, mes }: DiaLocal, n: number): DiaLocal {
  const d = new Date(Date.UTC(anio, mes - 1 + n, 1));
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: 1 };
}

/** 0 = lunes … 6 = domingo. */
export function diaSemana({ anio, mes, dia }: DiaLocal): number {
  return (new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay() + 6) % 7;
}

export function lunesDeLaSemana(d: DiaLocal): DiaLocal {
  return sumarDias(d, -diaSemana(d));
}

export function diasDelMes({ anio, mes }: DiaLocal): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

export function claveDia({ anio, mes, dia }: DiaLocal): string {
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** Lee "AAAA-MM-DD"; devuelve null si no es una fecha válida. */
export function leerDia(texto: string | undefined | null): DiaLocal | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto ?? "");
  if (!m) return null;
  const d = { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
  if (d.mes < 1 || d.mes > 12 || d.dia < 1 || d.dia > diasDelMes(d)) return null;
  return d;
}

export function mismoDia(a: DiaLocal, b: DiaLocal): boolean {
  return a.anio === b.anio && a.mes === b.mes && a.dia === b.dia;
}
