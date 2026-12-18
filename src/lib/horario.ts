/**
 * Horario de apertura de una empresa (`empresas.horario`), p. ej.
 * {"lun-vie": [["09:00","14:00"],["16:00","20:00"]], "sab": [["10:00","13:00"]]}.
 * Claves: un día (lun, mar, mie, jue, vie, sab, dom) o un rango ("lun-vie").
 */

const DIAS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"] as const;
type Dia = (typeof DIAS)[number];
type Tramos = [string, string][];

function diasDeClave(clave: string): Dia[] {
  const [desde, hasta] = clave.toLowerCase().split("-").map((s) => s.trim()) as [string, string | undefined];
  const i = DIAS.indexOf(desde as Dia);
  const j = hasta ? DIAS.indexOf(hasta as Dia) : i;
  if (i < 0 || j < 0 || j < i) return [];
  return DIAS.slice(i, j + 1);
}

function minutos(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Día de la semana y minuto del día del instante, en la zona dada. */
function momentoLocal(instante: Date, zona: string): { dia: Dia; minuto: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: zona, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(instante)
      .map((x) => [x.type, x.value]),
  );
  const ingles = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return { dia: DIAS[ingles.indexOf(p.weekday)], minuto: Number(p.hour) * 60 + Number(p.minute) };
}

/**
 * true si el instante cae fuera del horario; null si la empresa no tiene horario
 * definido (no se puede saber).
 */
export function fueraDeHorario(horario: unknown, instante: Date, zona: string): boolean | null {
  if (typeof horario !== "object" || horario === null || Array.isArray(horario)) return null;
  const entradas = Object.entries(horario as Record<string, Tramos>);
  if (entradas.length === 0) return null;

  const { dia, minuto } = momentoLocal(instante, zona);
  for (const [clave, tramos] of entradas) {
    if (!diasDeClave(clave).includes(dia) || !Array.isArray(tramos)) continue;
    for (const tramo of tramos) {
      const a = minutos(tramo?.[0] ?? "");
      const b = minutos(tramo?.[1] ?? "");
      if (a !== null && b !== null && minuto >= a && minuto < b) return false;
    }
  }
  return true;
}
