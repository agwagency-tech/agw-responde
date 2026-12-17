"use client";

import { useActionState } from "react";
import { accionConectarCalcom, accionInvitar, accionProbarCalcom } from "@/app/admin/actions";
import { Aviso, BotonEnviar, Campo, claseCampo, type EstadoFormulario } from "@/components/formulario";

export function FormularioInvitar({ empresaId }: { empresaId: string }) {
  const [estado, accion, enviando] = useActionState(accionInvitar, null as EstadoFormulario);
  return (
    <form action={accion} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="empresaId" value={empresaId} />
      <div className="flex-1">
        <Campo etiqueta="Email del usuario">
          <input name="email" type="email" required className={claseCampo} />
        </Campo>
      </div>
      <BotonEnviar enviando={enviando} texto="Enviar invitación" textoEnviando="Enviando…" />
      {estado && <Aviso tipo={estado.tipo} texto={estado.texto} />}
    </form>
  );
}

export function FormularioCalcom({ empresaId, conectado }: { empresaId: string; conectado: boolean }) {
  const [estado, accion, enviando] = useActionState(accionConectarCalcom, null as EstadoFormulario);
  const [estadoPrueba, probar, probando] = useActionState(accionProbarCalcom, null as EstadoFormulario);
  return (
    <div className="flex flex-col gap-4">
      {conectado && (
        <form action={probar} className="flex flex-col gap-2">
          <input type="hidden" name="empresaId" value={empresaId} />
          <div>
            <BotonEnviar enviando={probando} texto="Probar conexión" textoEnviando="Probando…" />
          </div>
          {estadoPrueba && <Aviso tipo={estadoPrueba.tipo} texto={estadoPrueba.texto} />}
        </form>
      )}
      <form action={accion} className="flex flex-col gap-3">
        <input type="hidden" name="empresaId" value={empresaId} />
        <p className="text-sm text-tinta-suave">
          {conectado ? "Para cambiar la key o el tipo de evento, vuelve a conectarlo:" : "Cal.com del cliente, en Settings, Developer, API keys."}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo etiqueta="API key de Cal.com">
            <input name="apiKey" type="password" autoComplete="off" required className={claseCampo} />
          </Campo>
          <Campo etiqueta="Id del tipo de evento">
            <input name="eventTypeId" inputMode="numeric" pattern="[0-9]+" required className={`${claseCampo} cifra`} />
          </Campo>
        </div>
        <div>
          <BotonEnviar enviando={enviando} texto={conectado ? "Reconectar" : "Conectar Cal.com"} textoEnviando="Comprobando…" />
        </div>
        {estado && <Aviso tipo={estado.tipo} texto={estado.texto} />}
      </form>
    </div>
  );
}
