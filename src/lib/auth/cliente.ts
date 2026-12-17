import "server-only";
import { redirect } from "next/navigation";
import { obtenerSesion, rutaDeInicio } from "./sesion";

/** Empresa del cliente con sesión; si no hay cliente, redirige a su inicio. */
export async function exigirCliente() {
  const sesion = await obtenerSesion();
  if (sesion.tipo !== "cliente") redirect(rutaDeInicio(sesion));
  return sesion.empresa;
}
