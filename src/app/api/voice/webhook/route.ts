import { serverEnv } from "@/config/env";
import { registrarLlamada } from "@/services/calls";
import { leerEvento, verificarFirma } from "@/services/voice/elevenlabs";

/**
 * Webhook post-call de ElevenLabs. Orden: firma → formato → registro.
 * Respuestas sin detalle: el detalle del error queda en eventos_webhook.error.
 */
export async function POST(request: Request) {
  const secreto = serverEnv().ELEVENLABS_WEBHOOK_SECRET;
  if (!secreto) return Response.json({ error: "no_configurado" }, { status: 503 });

  const cuerpo = await request.text();
  if (!verificarFirma(cuerpo, request.headers.get("elevenlabs-signature"), secreto)) {
    return Response.json({ error: "firma" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(cuerpo);
  } catch {
    return Response.json({ error: "formato" }, { status: 400 });
  }

  const evento = leerEvento(json);
  if (evento.tipo === "invalido") return Response.json({ error: "formato" }, { status: 400 });
  // Audio y fallos de inicio de llamada: se aceptan para que ElevenLabs no reintente.
  if (evento.tipo === "ignorado") return Response.json({ ok: true, ignorado: evento.motivo });

  try {
    const estado = await registrarLlamada(evento.llamada, evento.payloadGuardado);
    // 200 también con agente desconocido: reintentar no lo arregla.
    return Response.json({ ok: true, estado });
  } catch (e) {
    console.error("[voice/webhook] registro fallido", e instanceof Error ? e.message : "desconocido");
    // 500: ElevenLabs reintenta y el registro es idempotente.
    return Response.json({ error: "interno" }, { status: 500 });
  }
}
