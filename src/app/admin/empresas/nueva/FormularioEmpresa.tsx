"use client";

import { useActionState } from "react";
import { accionCrearEmpresa } from "@/app/admin/actions";
import { Aviso, BotonEnviar, Campo, claseCampo, type EstadoFormulario } from "@/components/formulario";
import { ETIQUETA_PLAN, ETIQUETA_SECTOR } from "@/lib/formato";
import { MINUTOS_POR_PLAN } from "@/lib/planes";

export function FormularioEmpresa() {
  const [estado, accion, enviando] = useActionState(accionCrearEmpresa, null as EstadoFormulario);
  return (
    <form action={accion} className="flex max-w-md flex-col gap-4">
      <Campo etiqueta="Nombre del negocio">
        <input name="nombre" required minLength={2} maxLength={120} className={claseCampo} />
      </Campo>
      <Campo etiqueta="Sector">
        <select name="sector" required className={claseCampo} defaultValue="inmobiliaria">
          {Object.entries(ETIQUETA_SECTOR).map(([valor, texto]) => (
            <option key={valor} value={valor}>{texto}</option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Plan">
        <select name="plan" required className={claseCampo} defaultValue="starter">
          {Object.entries(MINUTOS_POR_PLAN).map(([valor, minutos]) => (
            <option key={valor} value={valor}>
              {ETIQUETA_PLAN[valor] ?? valor} · {minutos} min
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Zona horaria">
        <input name="zonaHoraria" required defaultValue="Europe/Madrid" className={claseCampo} />
      </Campo>
      {estado && <Aviso tipo={estado.tipo} texto={estado.texto} />}
      <div>
        <BotonEnviar enviando={enviando} texto="Crear empresa" textoEnviando="Creando…" />
      </div>
    </form>
  );
}
