import { redirect } from "next/navigation";
import { obtenerSesion, rutaDeInicio } from "@/lib/auth/sesion";

export default async function Inicio() {
  redirect(rutaDeInicio(await obtenerSesion()));
}
