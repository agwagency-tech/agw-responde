import Link from "next/link";
import { ETIQUETA_RESULTADO } from "@/lib/formato";

export function Tarjeta({ titulo, children, accion }: { titulo?: string; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <section className="rounded-card border border-borde bg-superficie p-5">
      {(titulo || accion) && (
        <div className="mb-3 flex items-center justify-between gap-4">
          {titulo && <h2 className="text-sm font-semibold text-tinta">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <div className="rounded-card border border-borde bg-superficie p-5">
      <p className="text-sm text-tinta-suave">{etiqueta}</p>
      <p className="cifra mt-1 text-3xl text-marca-900">{valor}</p>
      {detalle && <p className="mt-1 text-xs text-tinta-suave">{detalle}</p>}
    </div>
  );
}

/** Estados: verde para lo recuperado, ámbar para lo pendiente, gris para el resto. Nunca decorativo. */
export function EtiquetaResultado({ resultado }: { resultado: string }) {
  const estilo =
    resultado === "cita" || resultado === "lead"
      ? "bg-marca-100 text-marca-900"
      : resultado === "colgada"
        ? "bg-muted text-tinta-suave"
        : "bg-muted text-tinta";
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${estilo}`}>
      {ETIQUETA_RESULTADO[resultado] ?? resultado}
    </span>
  );
}

export function BarraUso({ usados, incluidos }: { usados: number; incluidos: number }) {
  const pct = incluidos > 0 ? Math.min(100, Math.round((usados / incluidos) * 100)) : 0;
  const color = usados > incluidos ? "bg-rojo-700" : pct >= 80 ? "bg-ambar-500" : "bg-marca-600";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="meter" aria-valuenow={usados} aria-valuemin={0} aria-valuemax={incluidos}>
      <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <p className="py-6 text-center text-sm text-tinta-suave">{texto}</p>;
}

export function ErrorCarga() {
  return (
    <p className="rounded-base bg-rojo-100 px-3 py-2 text-sm text-rojo-700">
      No se pudieron cargar los datos. Vuelve a intentarlo en unos minutos.
    </p>
  );
}

export function EnlaceBoton({ href, children, activo = false }: { href: string; children: React.ReactNode; activo?: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-base border px-3 py-1.5 text-sm font-medium ${
        activo ? "border-marca-700 bg-marca-700 text-white" : "border-borde bg-superficie text-tinta hover:bg-marca-50"
      }`}
    >
      {children}
    </Link>
  );
}
