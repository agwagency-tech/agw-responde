import Link from "next/link";
import { exigirCliente } from "@/lib/auth/cliente";
import { citasEntre } from "@/services/panel";
import { EnlaceBoton, ErrorCarga } from "@/components/ui";
import {
  claveDia,
  diaLocal,
  diasDelMes,
  inicioDelDia,
  leerDia,
  lunesDeLaSemana,
  mismoDia,
  sumarDias,
  sumarMeses,
  type DiaLocal,
} from "@/lib/fechas";
import { hora, nombreMes } from "@/lib/formato";

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type Cita = Awaited<ReturnType<typeof citasEntre>>["citas"][number];

function enlace(vista: "mes" | "semana", fecha: DiaLocal) {
  return `/panel/calendario?vista=${vista}&fecha=${claveDia(fecha)}`;
}

export default async function CalendarioPage({ searchParams }: PageProps<"/panel/calendario">) {
  const empresa = await exigirCliente();
  const zona = empresa.zona_horaria;
  const sp = await searchParams;
  const vista = sp.vista === "semana" ? "semana" : "mes";
  const hoy = diaLocal(new Date(), zona);
  const fecha = leerDia(typeof sp.fecha === "string" ? sp.fecha : null) ?? hoy;

  // Días visibles: semanas completas de lunes a domingo.
  const primero = vista === "mes" ? lunesDeLaSemana({ ...fecha, dia: 1 }) : lunesDeLaSemana(fecha);
  const ultimoMes = { ...fecha, dia: diasDelMes(fecha) };
  const numDias = vista === "mes" ? Math.ceil((diasEntre(primero, ultimoMes) + 1) / 7) * 7 : 7;
  const dias = Array.from({ length: numDias }, (_, i) => sumarDias(primero, i));

  const { citas, error } = await citasEntre(
    empresa.id,
    inicioDelDia(primero, zona),
    inicioDelDia(sumarDias(primero, numDias), zona),
  );

  const porDia = new Map<string, Cita[]>();
  for (const c of citas) {
    const k = claveDia(diaLocal(new Date(c.inicio), zona));
    porDia.set(k, [...(porDia.get(k) ?? []), c]);
  }

  const anterior = vista === "mes" ? sumarMeses(fecha, -1) : sumarDias(fecha, -7);
  const siguiente = vista === "mes" ? sumarMeses(fecha, 1) : sumarDias(fecha, 7);
  const titulo =
    vista === "mes"
      ? nombreMes(fecha.anio, fecha.mes)
      : `Semana del ${primero.dia} de ${nombreMes(primero.anio, primero.mes).toLowerCase()}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <EnlaceBoton href={enlace(vista, anterior)}>←</EnlaceBoton>
        <EnlaceBoton href={enlace(vista, hoy)}>Hoy</EnlaceBoton>
        <EnlaceBoton href={enlace(vista, siguiente)}>→</EnlaceBoton>
        <h2 className="ml-2 text-base font-semibold first-letter:uppercase">{titulo}</h2>
        <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
          <EnlaceBoton href={enlace("mes", fecha)} activo={vista === "mes"}>Mes</EnlaceBoton>
          <EnlaceBoton href={enlace("semana", fecha)} activo={vista === "semana"}>Semana</EnlaceBoton>
        </div>
      </div>

      {error && <ErrorCarga />}

      {/* Móvil: agenda por días. Una rejilla de 7 columnas no cabe en 375 px. */}
      <div className="rounded-card border border-borde bg-superficie sm:hidden">
        {(() => {
          const visibles = dias.filter((d) => (vista === "semana" || d.mes === fecha.mes) && (porDia.get(claveDia(d))?.length ?? 0) > 0);
          if (visibles.length === 0) {
            return <p className="py-6 text-center text-sm text-tinta-suave">{vista === "mes" ? "Sin citas este mes." : "Sin citas esta semana."}</p>;
          }
          return (
            <ul className="divide-y divide-borde">
              {visibles.map((d) => {
                const lista = porDia.get(claveDia(d)) ?? [];
                return (
                  <li key={claveDia(d)} className="flex flex-col gap-2 p-3">
                    <span className={`text-sm font-medium first-letter:uppercase ${mismoDia(d, hoy) ? "text-marca-700" : ""}`}>
                      {nombreDia(d)}
                      {mismoDia(d, hoy) && " · hoy"}
                    </span>
                    {lista.map((c) => (
                      <CitaChip key={c.id} cita={c} zona={zona} detallada />
                    ))}
                  </li>
                );
              })}
            </ul>
          );
        })()}
      </div>

      <div className="hidden overflow-hidden rounded-card border border-borde bg-superficie sm:block">
        <div className="grid grid-cols-7 border-b border-borde bg-muted text-xs font-medium text-tinta-suave">
          {DIAS.map((d) => (
            <div key={d} className="px-2 py-2">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {dias.map((d) => {
            const lista = porDia.get(claveDia(d)) ?? [];
            const fuera = vista === "mes" && d.mes !== fecha.mes;
            const max = vista === "mes" ? 3 : lista.length;
            return (
              <div
                key={claveDia(d)}
                className={`flex flex-col gap-1 border-b border-r border-borde p-2 ${vista === "mes" ? "min-h-28" : "min-h-80"} ${
                  fuera ? "bg-fondo" : ""
                }`}
              >
                <span
                  className={`cifra self-start text-xs ${
                    mismoDia(d, hoy) ? "rounded-full bg-marca-700 px-1.5 text-white" : fuera ? "text-tinta-suave/60" : "text-tinta-suave"
                  }`}
                >
                  {d.dia}
                </span>
                {lista.slice(0, max).map((c) => (
                  <CitaChip key={c.id} cita={c} zona={zona} detallada={vista === "semana"} />
                ))}
                {lista.length > max && (
                  <Link href={enlace("semana", d)} className="text-xs text-marca-700 hover:underline">
                    +{lista.length - max} más
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-tinta-suave">
        Las citas vienen de las reservas que hace el asistente en Cal.com. Para mover o cancelar una cita, hazlo desde Cal.com.
      </p>
    </div>
  );
}

function CitaChip({ cita, zona, detallada }: { cita: Cita; zona: string; detallada: boolean }) {
  const cancelada = cita.estado === "cancelada";
  const clase = `block rounded-base px-1.5 py-1 text-xs ${
    cancelada ? "bg-muted text-tinta-suave line-through" : "bg-marca-100 text-marca-900 hover:bg-marca-50"
  }`;
  const contenido = (
    <>
      <span className="cifra font-semibold">{hora(cita.inicio, zona)}</span> <span className="break-words">{cita.titulo ?? "Cita"}</span>
      {detallada && cita.leads?.nombre && <span className="mt-0.5 block text-tinta-suave">{cita.leads.nombre}</span>}
    </>
  );
  return cita.llamada_id ? (
    <Link href={`/panel/llamadas/${cita.llamada_id}`} className={clase}>{contenido}</Link>
  ) : (
    <span className={clase}>{contenido}</span>
  );
}

function diasEntre(a: DiaLocal, b: DiaLocal) {
  return Math.round((Date.UTC(b.anio, b.mes - 1, b.dia) - Date.UTC(a.anio, a.mes - 1, a.dia)) / 86_400_000);
}

/** "lunes, 21 de diciembre" a partir del día local (sin zona: el día ya es local). */
function nombreDia(d: DiaLocal) {
  return new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(
    new Date(Date.UTC(d.anio, d.mes - 1, d.dia, 12)),
  );
}
