import { Logo } from "@/components/marca/Logo";
import { NavLateral, type ItemNav } from "@/components/NavLateral";
import { cerrarSesion } from "@/app/login/actions";

/** Estructura común del panel: barra lateral verde y contenido sobre fondo claro. */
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
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col gap-8 bg-marca-900 p-5">
        <Logo sobreVerde />
        <NavLateral items={items} />
        <form action={cerrarSesion} className="mt-auto">
          <button type="submit" className="text-sm text-white/70 hover:text-white">
            Cerrar sesión
          </button>
        </form>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="border-b border-borde bg-superficie px-8 py-4">
          <h1 className="text-lg font-semibold">{titulo}</h1>
          {subtitulo && <p className="text-sm text-tinta-suave">{subtitulo}</p>}
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}

export function EnConstruccion({ que }: { que: string }) {
  return (
    <div className="rounded-card border border-borde bg-superficie p-6 text-sm text-tinta-suave">
      {que} llega en la siguiente fase del portal.
    </div>
  );
}
