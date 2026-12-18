import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth/admin";
import { erroresWebhook, obtenerEmpresa } from "@/services/admin";
import { listarLlamadas, resumenMes } from "@/services/panel";
import { BarraUso, ErrorCarga, EtiquetaResultado, Kpi, Tarjeta, Vacio } from "@/components/ui";
import { ETIQUETA_PLAN, ETIQUETA_SECTOR, duracion, entero, euros, fechaCorta, hora } from "@/lib/formato";
import { hayClaveSecreta } from "@/lib/supabase/admin";
import { estadoCalcom, listarUsuarios } from "@/services/altas";
import { Aviso } from "@/components/formulario";
import { FormularioAgente, FormularioCalcom, FormularioInvitar } from "./FormulariosAlta";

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
  const conClave = hayClaveSecreta();
  const [usuarios, calcom] = conClave
    ? await Promise.all([listarUsuarios(empresa.id), estadoCalcom(empresa.id)])
    : [{ usuarios: [], error: null }, null];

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
          Agente: {empresa.voice_agent_id ?? "sin asignar"} · Desvío:{" "}
          {empresa.telefono_desvio ?? "sin número"}
        </p>
      </div>

      {(resumen.error || llamadas.error || errores.error) && <ErrorCarga />}

      {!conClave && <Aviso tipo="error" texto="Falta SUPABASE_SECRET_KEY: no se pueden invitar usuarios ni conectar Cal.com." />}

      {conClave && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Tarjeta titulo="Usuarios">
            {usuarios.error && <ErrorCarga />}
            {usuarios.usuarios.length === 0 ? (
              <Vacio texto="Sin usuarios. Invita al dueño del negocio." />
            ) : (
              <ul className="mb-4 divide-y divide-borde">
                {usuarios.usuarios.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="truncate">{u.email}</span>
                    <span className="text-xs text-tinta-suave">{u.rol}</span>
                    {u.pendiente && (
                      <span className="ml-auto rounded-full bg-ambar-100 px-2 py-0.5 text-xs font-medium text-ambar-700">Invitación pendiente</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <FormularioInvitar empresaId={empresa.id} />
          </Tarjeta>

          <Tarjeta titulo="Cal.com">
            <p className="mb-3 text-sm">
              {calcom ? (
                <>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${calcom.estado === "ok" ? "bg-marca-100 text-marca-900" : "bg-rojo-100 text-rojo-700"}`}>
                    {calcom.estado === "ok" ? "Conectado" : "Con error"}
                  </span>{" "}
                  <span className="cifra font-normal">evento {empresa.calcom_event_type_id}</span>
                  <span className="text-tinta-suave"> · comprobado el {fechaCorta(calcom.comprobado_en, zona)} a las {hora(calcom.comprobado_en, zona)}</span>
                  {calcom.ultimo_error && <span className="block text-rojo-700">{calcom.ultimo_error}</span>}
                </>
              ) : (
                <span className="text-tinta-suave">Sin conectar.</span>
              )}
            </p>
            <FormularioCalcom empresaId={empresa.id} conectado={Boolean(calcom)} />
          </Tarjeta>

          <Tarjeta titulo="Agente de voz">
            <FormularioAgente empresaId={empresa.id} agenteId={empresa.voice_agent_id} />
          </Tarjeta>
        </div>
      )}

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
              <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm sm:flex-nowrap">
                <span className="cifra w-28 shrink-0 font-normal text-tinta-suave">
                  {fechaCorta(l.inicio, zona)} · {hora(l.inicio, zona)}
                </span>
                <EtiquetaResultado resultado={l.resultado} />
                <span className="cifra ml-auto shrink-0 font-normal text-tinta-suave sm:order-last">{duracion(l.duracion_s)}</span>
                <span className="w-full truncate sm:w-auto">{l.resumen}</span>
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
                <span className="cifra block break-all text-xs font-normal text-tinta-suave sm:ml-2 sm:inline">{e.proveedor}/{e.evento_id}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
