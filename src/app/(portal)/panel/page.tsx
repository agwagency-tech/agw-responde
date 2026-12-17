import Link from "next/link";
import { exigirCliente } from "@/lib/auth/cliente";
import { resumenMes } from "@/services/panel";
import { BarraUso, ErrorCarga, EtiquetaResultado, Kpi, Tarjeta, Vacio } from "@/components/ui";
import { entero, fechaCorta, hora, nombreMes } from "@/lib/formato";
import { diaLocal } from "@/lib/fechas";

function comparar(actual: number, previo: number | null | undefined) {
  if (previo == null) return undefined;
  const diff = actual - previo;
  if (diff === 0) return "Igual que el mes pasado";
  return `${diff > 0 ? "+" : ""}${diff} respecto al mes pasado`;
}

export default async function MetricasPage() {
  const empresa = await exigirCliente();
  const zona = empresa.zona_horaria;
  const { actual, previo, proximasCitas, ultimasRecuperadas, error } = await resumenMes(empresa.id, zona);
  const hoy = diaLocal(new Date(), zona);

  const recuperadas = actual?.recuperadas ?? 0;
  const usados = actual?.minutos_usados ?? 0;
  const incluidos = actual?.minutos_incluidos ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {error && <ErrorCarga />}
      <p className="text-sm text-tinta-suave">{nombreMes(hoy.anio, hoy.mes)}</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          etiqueta="Llamadas recuperadas"
          valor={entero(recuperadas)}
          detalle={comparar(recuperadas, previo?.recuperadas)}
        />
        <Kpi etiqueta="Citas reservadas" valor={entero(actual?.citas ?? 0)} detalle={comparar(actual?.citas ?? 0, previo?.citas)} />
        <Kpi etiqueta="Leads" valor={entero(actual?.leads ?? 0)} detalle={comparar(actual?.leads ?? 0, previo?.leads)} />
        <Kpi etiqueta="Llamadas atendidas" valor={entero(actual?.llamadas ?? 0)} detalle={comparar(actual?.llamadas ?? 0, previo?.llamadas)} />
      </div>

      <Tarjeta titulo="Minutos del mes" accion={<Link href="/panel/plan" className="text-sm text-marca-700 hover:underline">Ver plan</Link>}>
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span>
            <span className="cifra text-lg">{entero(usados)}</span> de <span className="cifra">{entero(incluidos)}</span> minutos
          </span>
          {usados > incluidos && <span className="text-rojo-700">Exceso de {entero(usados - incluidos)} min</span>}
        </div>
        <BarraUso usados={usados} incluidos={incluidos} />
      </Tarjeta>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Tarjeta titulo="Próximas citas" accion={<Link href="/panel/calendario" className="text-sm text-marca-700 hover:underline">Calendario</Link>}>
          {proximasCitas.length === 0 ? (
            <Vacio texto="No hay citas próximas." />
          ) : (
            <ul className="divide-y divide-borde">
              {proximasCitas.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span className="truncate">{c.titulo ?? "Cita"}</span>
                  <span className="cifra shrink-0 text-tinta-suave">
                    {fechaCorta(c.inicio, zona)} · {hora(c.inicio, zona)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo="Últimas llamadas recuperadas" accion={<Link href="/panel/llamadas?recuperadas=1" className="text-sm text-marca-700 hover:underline">Ver todas</Link>}>
          {ultimasRecuperadas.length === 0 ? (
            <Vacio texto="Todavía no hay llamadas recuperadas." />
          ) : (
            <ul className="divide-y divide-borde">
              {ultimasRecuperadas.map((l) => (
                <li key={l.id} className="py-2 text-sm">
                  <Link href={`/panel/llamadas/${l.id}`} className="flex items-center gap-3 hover:text-marca-700">
                    <EtiquetaResultado resultado={l.resultado} />
                    <span className="truncate">{l.resumen}</span>
                    <span className="cifra ml-auto shrink-0 text-tinta-suave">{fechaCorta(l.inicio, zona)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  );
}
