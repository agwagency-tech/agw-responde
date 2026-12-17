import "server-only";
import { redirect } from "next/navigation";
import { obtenerSesion, rutaDeInicio } from "./sesion";

/** Solo personal de AGW; si no, redirige a su inicio. */
export async function exigirAdmin() {
  const sesion = await obtenerSesion();
  if (sesion.tipo !== "admin") redirect(rutaDeInicio(sesion));
  return sesion;
}
