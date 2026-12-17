import { redirect } from "next/navigation";
import { Logo } from "@/components/marca/Logo";
import { obtenerSesion, rutaDeInicio } from "@/lib/auth/sesion";
import { cerrarSesion } from "./actions";
import { FormularioLogin } from "./FormularioLogin";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const sesion = await obtenerSesion();
  if (sesion.tipo === "admin" || sesion.tipo === "cliente") redirect(rutaDeInicio(sesion));

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-card border border-borde bg-superficie p-8">
        <div className="mb-6 flex flex-col gap-2">
          <Logo />
          <p className="text-sm text-tinta-suave">Accede al panel de tu recepción con IA.</p>
        </div>
        {error === "enlace" && (
          <p role="alert" className="mb-4 rounded-base bg-ambar-100 px-3 py-2 text-sm text-ambar-700">
            El enlace ha caducado o ya se usó. Pide a AGW que te reenvíe la invitación.
          </p>
        )}
        {sesion.tipo === "sin_empresa" ? (
          <div className="flex flex-col gap-4">
            <p className="rounded-base bg-ambar-100 px-3 py-2 text-sm text-ambar-700">
              Tu usuario todavía no está asociado a ninguna empresa. Escríbenos y lo activamos.
            </p>
            <form action={cerrarSesion}>
              <button type="submit" className="text-sm font-medium text-marca-700 underline">
                Cerrar sesión
              </button>
            </form>
          </div>
        ) : (
          <FormularioLogin />
        )}
      </div>
    </main>
  );
}
