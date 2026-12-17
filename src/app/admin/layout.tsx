import { redirect } from "next/navigation";
import { Estructura } from "@/components/Estructura";
import { obtenerSesion, rutaDeInicio } from "@/lib/auth/sesion";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const sesion = await obtenerSesion();
  if (sesion.tipo !== "admin") redirect(rutaDeInicio(sesion));

  return (
    <Estructura titulo="Panel de AGW" subtitulo={sesion.email} items={[{ href: "/admin", etiqueta: "Clientes" }]}>
      {children}
    </Estructura>
  );
}
