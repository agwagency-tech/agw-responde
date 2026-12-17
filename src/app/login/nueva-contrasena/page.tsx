import { redirect } from "next/navigation";
import { Logo } from "@/components/marca/Logo";
import { obtenerSesion } from "@/lib/auth/sesion";
import { FormularioContrasena } from "./FormularioContrasena";

export default async function NuevaContrasenaPage() {
  const sesion = await obtenerSesion();
  if (sesion.tipo === "anonimo") redirect("/login?error=enlace");

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-card border border-borde bg-superficie p-8">
        <div className="mb-6 flex flex-col gap-2">
          <Logo />
          <p className="text-sm text-tinta-suave">Elige la contraseña con la que entrarás a tu panel.</p>
        </div>
        <FormularioContrasena />
      </div>
    </main>
  );
}
