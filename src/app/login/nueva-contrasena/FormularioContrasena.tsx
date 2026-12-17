"use client";

import { useActionState } from "react";
import { Aviso, BotonEnviar, Campo, claseCampo, type EstadoFormulario } from "@/components/formulario";
import { guardarContrasena } from "./actions";

export function FormularioContrasena() {
  const [estado, accion, enviando] = useActionState(guardarContrasena, null as EstadoFormulario);
  return (
    <form action={accion} className="flex flex-col gap-4">
      <Campo etiqueta="Nueva contraseña">
        <input name="password" type="password" autoComplete="new-password" minLength={10} required className={claseCampo} />
      </Campo>
      <Campo etiqueta="Repítela">
        <input name="repetir" type="password" autoComplete="new-password" minLength={10} required className={claseCampo} />
      </Campo>
      {estado && <Aviso tipo={estado.tipo} texto={estado.texto} />}
      <BotonEnviar enviando={enviando} texto="Guardar y entrar" textoEnviando="Guardando…" />
    </form>
  );
}
