import { serverEnv } from "@/config/env";
import { secretoValido } from "@/lib/auth/secreto";
import { pedirHuecos } from "@/lib/validation/herramientas";
import { huecosParaAgente } from "@/services/agenda";

/**
 * Herramienta del agente de voz: huecos libres en Cal.com.
 * Cabecera x-agw-tools-secret = VOICE_TOOLS_SECRET. La empresa sale del agente.
 */
export async function POST(request: Request) {
  const secreto = serverEnv().VOICE_TOOLS_SECRET;
  if (!secreto) return Response.json({ error: "no_configurado" }, { status: 503 });
  if (!secretoValido(request.headers.get("x-agw-tools-secret"), secreto)) {
    return Response.json({ error: "secreto" }, { status: 401 });
  }

  const pedido = pedirHuecos.safeParse(await request.json().catch(() => null));
  if (!pedido.success) return Response.json({ ok: false, mensaje: "Petición no válida." }, { status: 400 });

  try {
    return Response.json(await huecosParaAgente(pedido.data));
  } catch (e) {
    console.error("[voice/tools/huecos] fallo", e instanceof Error ? e.message : "desconocido");
    return Response.json({ ok: false, mensaje: "La agenda no está disponible ahora. Toma nota y di que el equipo confirmará la cita." });
  }
}
