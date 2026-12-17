import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth/admin";
import { erroresWebhook, obtenerEmpresa } from "@/services/admin";
import { listarLlamadas, resumenMes } from "@/services/panel";
import { BarraUso, ErrorCarga, EtiquetaResultado, Kpi, Tarjeta, Vacio } from "@/components/ui";
import { ETIQUETA_PLAN, ETIQUETA_SECTOR, duracion, entero, euros, fechaCorta, hora } from "@/lib/formato";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function FichaEmpresaPage({ params }: PageProps<"/admin/empresas/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { empresa, error } = await obtenerEmpresa(id);
  if (error) return <ErrorCarga />;
  if (!empresa) notFound();
  const zona = empresa.zona_horaria;

  const [resumen, llamadas, errores] = await Promise.all([
    resumenMes(empresa.id, zona),
    listarLlamadas(empresa.id, { pagina: 1 }),
    erroresWebhook(empresa.id, 10),
  ]);
  const actual = resumen.actual;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin" className="text-sm text-marca-700 hover:underline">← Volver a clientes</Link>

      <div>
        <h2 className="text-xl font-semibold">{empresa.nombre}</h2>
        <p className="text-sm text-tinta-suave">
          {ETIQUETA_SECTOR[empresa.sector]} · Plan {ETIQUETA_PLAN[empresa.plan]} · {entero(empresa.minutos_incluidos)} min ·{" "}
          {euros(Number(empresa.precio_exceso_eur))}/min extra
        </p>
        <p className="cifra mt-1 text-xs font-normal text-tinta-suave">
          Agente: {empresa.voice_agent_id ?? "sin asignar"} · Cal.com: {empresa.calcom_event_type_id ?? "sin conectar"} · Desvío:{" "}
          {empresa.telefono_desvio ?? "sin número"}
        </p>
      </div>

      {(resumen.error || llamadas.error || errores.error) && <ErrorCarga />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Recuperadas este mes" valor={entero(actual?.recuperadas ?? 0)} />
        <Kpi etiqueta="Citas este mes" valor={entero(actual?.citas ?? 0)} />
        <Kpi etiqueta="Leads este mes" valor={entero(actual?.leads ?? 0)} />
        <Kpi etiqueta="Exceso a facturar" valor={euros(Number(actual?.importe_exceso_eur ?? 0))} />
      </div>

      <Tarjeta titulo="Minutos del mes">
        <p className="mb-2 text-sm">
          <span className="cifra text-lg">{entero(actual?.minutos_usados ?? 0)}</span> de{" "}
          <span className="cifra">{entero(empresa.minutos_incluidos)}</span>
        </p>
        <BarraUso usados={actual?.minutos_usados ?? 0} incluidos={empresa.minutos_incluidos} />
      </Tarjeta>

      <Tarjeta titulo="Últimas llamadas">
        {llamadas.llamadas.length === 0 ? (
          <Vacio texto="Sin llamadas." />
        ) : (
          <ul className="divide-y divide-borde">
            {llamadas.llamadas.slice(0, 10).map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="cifra w-28 shrink-0 font-normal text-tinta-suave">
                  {fechaCorta(l.inicio, zona)} · {hora(l.inicio, zona)}
                </span>
                <EtiquetaResultado resultado={l.resultado} />
                <span className="truncate">{l.resumen}</span>
                <span className="cifra ml-auto shrink-0 font-normal text-tinta-suave">{duracion(l.duracion_s)}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta titulo="Errores de webhook">
        {errores.errores.length === 0 ? (
          <Vacio texto="Sin errores registrados." />
        ) : (
          <ul className="divide-y divide-borde">
            {errores.errores.map((e) => (
              <li key={e.id} className="py-2 text-sm">
                <span className="cifra font-normal text-tinta-suave">
                  {fechaCorta(e.recibido_en, zona)} · {hora(e.recibido_en, zona)}
                </span>{" "}
                <span className="text-rojo-700">{e.error}</span>
                <span className="cifra ml-2 text-xs font-normal text-tinta-suave">{e.proveedor}/{e.evento_id}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
