import { serverEnv } from "@/config/env";
import { secretoValido } from "@/lib/auth/secreto";
import { pedirReserva } from "@/lib/validation/herramientas";
import { reservarParaAgente } from "@/services/agenda";

/**
 * Herramienta del agente de voz: reserva una cita en Cal.com.
 * Cabecera x-agw-tools-secret = VOICE_TOOLS_SECRET. La empresa sale del agente.
 */
export async function POST(request: Request) {
  const secreto = serverEnv().VOICE_TOOLS_SECRET;
  if (!secreto) {
    console.error("[voice/tools/reservar] falta VOICE_TOOLS_SECRET");
    return Response.json({ error: "no_configurado" }, { status: 503 });
  }
  if (!secretoValido(request.headers.get("x-agw-tools-secret"), secreto)) {
    console.warn("[voice/tools/reservar] 401: cabecera x-agw-tools-secret", request.headers.has("x-agw-tools-secret") ? "distinta" : "ausente");
    return Response.json({ error: "secreto" }, { status: 401 });
  }

  const pedido = pedirReserva.safeParse(await request.json().catch(() => null));
  if (!pedido.success) {
    // Solo los nombres de los campos, nunca sus valores.
    console.warn("[voice/tools/reservar] 400: campos no válidos", pedido.error.issues.map((i) => i.path.join(".")).join(", "));
    return Response.json({ ok: false, mensaje: "Petición no válida." }, { status: 400 });
  }

  try {
    return Response.json(await reservarParaAgente(pedido.data));
  } catch (e) {
    console.error("[voice/tools/reservar] fallo", e instanceof Error ? e.message : "desconocido");
    return Response.json({ ok: false, mensaje: "La agenda no está disponible ahora. Toma nota y di que el equipo confirmará la cita." });
  }
}
