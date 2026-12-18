import { Logo } from "@/components/marca/Logo";
import { NavLateral, type ItemNav } from "@/components/NavLateral";
import { cerrarSesion } from "@/app/login/actions";

/**
 * Estructura común del panel. En escritorio (lg+): barra lateral verde.
 * En móvil e iPad: barra superior verde con el menú en una fila desplazable.
 */
export function Estructura({
  titulo,
  subtitulo,
  items,
  children,
}: {
  titulo: string;
  subtitulo?: string | null;
  items: ItemNav[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="sticky top-0 z-10 flex shrink-0 flex-col gap-3 bg-marca-900 px-4 pt-3 pb-2 lg:static lg:h-auto lg:w-60 lg:gap-8 lg:p-5">
        <div className="flex items-center justify-between gap-4">
          <Logo sobreVerde />
          <form action={cerrarSesion} className="lg:hidden">
            <button type="submit" className="py-2 text-sm text-white/70 hover:text-white">
              Salir
            </button>
          </form>
        </div>
        <NavLateral items={items} />
        <form action={cerrarSesion} className="mt-auto hidden lg:block">
          <button type="submit" className="text-sm text-white/70 hover:text-white">
            Cerrar sesión
          </button>
        </form>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-borde bg-superficie px-4 py-3 sm:px-6 lg:px-8 lg:py-4">
          <h1 className="text-lg font-semibold">{titulo}</h1>
          {subtitulo && <p className="truncate text-sm text-tinta-suave">{subtitulo}</p>}
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
