import { redirect } from "next/navigation";
import { Estructura } from "@/components/Estructura";
import { obtenerSesion, rutaDeInicio } from "@/services/sesion";

const SECTOR: Record<string, string> = { inmobiliaria: "Inmobiliaria", fisio: "Fisioterapia", taller: "Taller" };

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const sesion = await obtenerSesion();
  if (sesion.tipo !== "cliente") redirect(rutaDeInicio(sesion));

  return (
    <Estructura
      titulo={sesion.empresa.nombre}
      subtitulo={`${SECTOR[sesion.empresa.sector] ?? ""} · Plan ${sesion.empresa.plan}`}
      items={[
        { href: "/panel", etiqueta: "Métricas" },
        { href: "/panel/calendario", etiqueta: "Calendario" },
        { href: "/panel/llamadas", etiqueta: "Llamadas" },
        { href: "/panel/plan", etiqueta: "Mi plan" },
      ]}
    >
      {children}
    </Estructura>
  );
}
