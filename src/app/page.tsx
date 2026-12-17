import { redirect } from "next/navigation";
import { obtenerSesion, rutaDeInicio } from "@/services/sesion";

export default async function Inicio() {
  redirect(rutaDeInicio(await obtenerSesion()));
}
