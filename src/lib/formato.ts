const LOCALE = "es-ES";

export function fechaCorta(instante: string | Date, zona: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: zona, day: "numeric", month: "short" }).format(new Date(instante));
}

export function fechaLarga(instante: string | Date, zona: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: zona,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(instante));
}

export function hora(instante: string | Date, zona: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: zona, hour: "2-digit", minute: "2-digit" }).format(
    new Date(instante),
  );
}

export function nombreMes(anio: number, mes: number): string {
  const t = new Intl.DateTimeFormat(LOCALE, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(anio, mes - 1, 1)),
  );
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** 125 → "2:05" */
export function duracion(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function euros(valor: number): string {
  return new Intl.NumberFormat(LOCALE, { style: "currency", currency: "EUR" }).format(valor);
}

export function entero(valor: number): string {
  return new Intl.NumberFormat(LOCALE).format(valor);
}

export const ETIQUETA_RESULTADO: Record<string, string> = {
  cita: "Cita",
  lead: "Lead",
  info: "Información",
  transferida: "Transferida",
  colgada: "Colgada",
};

export const ETIQUETA_PLAN: Record<string, string> = {
  starter: "Starter",
  growth: "Growth",
  business: "Business",
};

export const ETIQUETA_SECTOR: Record<string, string> = {
  inmobiliaria: "Inmobiliaria",
  fisio: "Fisioterapia",
  taller: "Taller",
};
