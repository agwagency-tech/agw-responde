import "server-only";
import { serverEnv } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Aviso por email al cliente con cada lead o cita que deja el agente.
 * Envío con la API de Resend (fetch, sin dependencias). Si falla, solo se
 * registra en el log: la llamada ya está guardada y se ve en el portal.
 */

const RESEND = "https://api.resend.com/emails";
const REMITENTE = "AGW Responde <avisos@agwresponde.com>";
const LOGO = "https://wpdpdyawvquaowaoveww.supabase.co/storage/v1/object/public/marca/logo-email.png";
const TIEMPO_MAX_MS = 8000;

export type Aviso = {
  empresa: string;
  /** El motivo no se incluye en fisio: puede contener datos de salud. */
  sector: "inmobiliaria" | "fisio" | "taller";
  nombre: string | null;
  telefono: string | null;
  motivo: string | null;
  /** Texto de la cita ("martes 23 de diciembre a las 10:00") o null si es solo un lead. */
  cita: string | null;
  fueraDeHorario: boolean;
  enlace: string;
};

function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Asunto, HTML y texto del aviso. Función pura: se prueba sin red. */
export function componerAviso(a: Aviso): { asunto: string; html: string; texto: string } {
  const quien = a.nombre ?? "Un cliente";
  const asunto = a.cita ? `Nueva cita: ${quien}, ${a.cita}` : `Nuevo contacto: ${quien}`;
  const filas: [string, string][] = [];
  if (a.nombre) filas.push(["Nombre", a.nombre]);
  if (a.telefono) filas.push(["Teléfono", a.telefono]);
  if (a.cita) filas.push(["Cita", a.cita]);
  if (a.motivo && a.sector !== "fisio") filas.push(["Motivo", a.motivo]);
  if (a.fueraDeHorario) filas.push(["Cuándo llamó", "Fuera de horario"]);

  const intro = a.cita
    ? "Tu recepcionista ha reservado una cita en tu calendario."
    : "Tu recepcionista ha atendido una llamada y ha tomado los datos para que le devuelvas la llamada.";

  const texto = [intro, "", ...filas.map(([k, v]) => `${k}: ${v}`), "", `Ver la llamada: ${a.enlace}`].join("\n");

  const filasHtml = filas
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#475569;font-size:14px;white-space:nowrap;">${escapar(k)}</td><td style="padding:6px 0;font-size:16px;color:#0f172a;">${escapar(v)}</td></tr>`,
    )
    .join("");

  const cuerpo = `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;">${escapar(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">${filasHtml}</table>`;
  const html = plantilla(asunto, a.cita ? "Nueva cita" : "Nuevo contacto", cuerpo, "Ver la llamada", a.enlace, a.empresa);
  return { asunto, html, texto };
}

function plantilla(asunto: string, titulo: string, cuerpoHtml: string, boton: string, enlace: string, empresa: string): string {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(asunto)}</title></head>
<body style="margin:0;padding:0;background-color:#f6faf7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6faf7;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8e4;border-radius:12px;overflow:hidden;">
<tr><td align="left" style="background-color:#14532d;padding:24px 32px;"><img src="${LOGO}" width="44" height="44" alt="AGW Responde" style="display:block;border:0;"></td></tr>
<tr><td style="padding:32px;font-family:'Fira Sans',Arial,Helvetica,sans-serif;color:#0f172a;">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600;">${escapar(titulo)}</h1>
${cuerpoHtml}
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-radius:8px;background-color:#15803d;">
<a href="${escapar(enlace)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapar(boton)}</a>
</td></tr></table>
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#64748b;">${escapar(empresa)} · Aviso automático de AGW Responde</p>
</td></tr></table></td></tr></table></body></html>`;
}

export type AvisoConsumo = {
  empresa: string;
  umbral: 80 | 100;
  usados: number;
  incluidos: number;
  precioExcesoEur: number;
  enlace: string;
};

const entero = (n: number) => new Intl.NumberFormat("es-ES").format(n);
const euros = (n: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);

/** Aviso de consumo de minutos al 80 % o al 100 % del plan. Función pura. */
export function componerAvisoConsumo(a: AvisoConsumo): { asunto: string; html: string; texto: string } {
  const asunto =
    a.umbral === 100
      ? `Has usado todos los minutos de tu plan (${entero(a.usados)} de ${entero(a.incluidos)})`
      : `Llevas el 80 % de los minutos de tu plan (${entero(a.usados)} de ${entero(a.incluidos)})`;
  const parrafos =
    a.umbral === 100
      ? [
          `Este mes tu recepcionista ha atendido ${entero(a.usados)} minutos de los ${entero(a.incluidos)} incluidos en tu plan.`,
          `Sigue atendiendo todas las llamadas con normalidad. Cada minuto extra se factura a ${euros(a.precioExcesoEur)} a final de mes.`,
          "Si te pasa a menudo, un plan mayor te sale más barato. Responde a este correo y lo vemos.",
        ]
      : [
          `Este mes tu recepcionista ha atendido ${entero(a.usados)} minutos de los ${entero(a.incluidos)} incluidos en tu plan.`,
          `Si los superas, nadie se queda sin atender: cada minuto extra se factura a ${euros(a.precioExcesoEur)}.`,
        ];
  const texto = [...parrafos, "", `Ver tu consumo: ${a.enlace}`].join("\n");
  const cuerpo = parrafos
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;">${escapar(p)}</p>`)
    .join("");
  const titulo = a.umbral === 100 ? "Minutos del plan agotados" : "Llevas el 80 % de tus minutos";
  return { asunto, html: plantilla(asunto, titulo, cuerpo, "Ver mi consumo", a.enlace, a.empresa), texto };
}

/** Emails de los usuarios de la empresa (owner y staff) y, si se pide, del personal de AGW. */
async function destinatarios(empresaId: string, conAdmins = false): Promise<string[]> {
  const supabase = createSupabaseAdminClient();
  const [usuarios, admins] = await Promise.all([
    supabase.from("usuarios_empresa").select("user_id").eq("empresa_id", empresaId),
    conAdmins ? supabase.from("agw_admins").select("user_id") : Promise.resolve({ data: [] as { user_id: string }[] }),
  ]);
  const ids = [...(usuarios.data ?? []), ...(admins.data ?? [])].map((u) => u.user_id);
  const emails = await Promise.all(
    ids.map(async (id) => (await supabase.auth.admin.getUserById(id)).data.user?.email ?? null),
  );
  return [...new Set(emails.filter((e): e is string => Boolean(e)))];
}

async function enviar(empresaId: string, mensaje: { asunto: string; html: string; texto: string }, conAdmins: boolean): Promise<ResultadoAviso> {
  const clave = serverEnv().NOTIFY_EMAIL_API_KEY;
  if (!clave) return "sin_clave";
  try {
    const para = await destinatarios(empresaId, conAdmins);
    if (para.length === 0) return "sin_destinatarios";
    const r = await fetch(RESEND, {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "content-type": "application/json" },
      body: JSON.stringify({ from: REMITENTE, to: para, subject: mensaje.asunto, html: mensaje.html, text: mensaje.texto }),
      signal: AbortSignal.timeout(TIEMPO_MAX_MS),
    });
    if (!r.ok) {
      console.error("[notify] Resend respondió", r.status);
      return "error";
    }
    return "enviado";
  } catch (e) {
    console.error("[notify] fallo", e instanceof Error ? e.name : "desconocido");
    return "error";
  }
}

export type ResultadoAviso = "enviado" | "sin_clave" | "sin_destinatarios" | "error";

export async function avisarCliente(empresaId: string, aviso: Aviso): Promise<ResultadoAviso> {
  return enviar(empresaId, componerAviso(aviso), false);
}

/** El aviso de consumo va al cliente y en copia al personal de AGW. */
export async function avisarConsumo(empresaId: string, aviso: AvisoConsumo): Promise<ResultadoAviso> {
  return enviar(empresaId, componerAvisoConsumo(aviso), true);
}
