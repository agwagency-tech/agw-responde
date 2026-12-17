import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirCliente } from "@/lib/auth/cliente";
import { obtenerLlamada } from "@/services/panel";
import { ErrorCarga, EtiquetaResultado, Tarjeta } from "@/components/ui";
import { duracion, fechaLarga } from "@/lib/formato";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CAMPO_DATOS: Record<string, string> = {
  tipo: "Tipo",
  primera_visita: "Primera visita",
  matricula: "Matrícula",
};

function valor(v: unknown) {
  if (typeof v === "boolean") return v ? "Sí" : "No";
  return String(v);
}

export default async function DetalleLlamadaPage({ params }: PageProps<"/panel/llamadas/[id]">) {
  const empresa = await exigirCliente();
  const zona = empresa.zona_horaria;
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { llamada, lead, cita, error } = await obtenerLlamada(empresa.id, id);
  if (error) return <ErrorCarga />;
  if (!llamada) notFound();

  const datos = lead && typeof lead.datos === "object" && !Array.isArray(lead.datos) ? Object.entries(lead.datos) : [];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/panel/llamadas" className="text-sm text-marca-700 hover:underline">← Volver a llamadas</Link>

      <Tarjeta>
        <div className="flex flex-wrap items-center gap-3">
          <EtiquetaResultado resultado={llamada.resultado} />
          <span className="text-sm first-letter:uppercase">{fechaLarga(llamada.inicio, zona)}</span>
          <span className="cifra text-sm text-tinta-suave">{duracion(llamada.duracion_s)} min</span>
          {llamada.fuera_de_horario && <span className="text-sm text-tinta-suave">Fuera de horario</span>}
          {llamada.telefono_llamante && <span className="cifra ml-auto text-sm">{llamada.telefono_llamante}</span>}
        </div>
        {llamada.resumen && <p className="mt-4 text-sm">{llamada.resumen}</p>}
      </Tarjeta>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {lead && (
          <Tarjeta titulo="Lead">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-tinta-suave">Nombre</dt>
              <dd>{lead.nombre ?? "—"}</dd>
              <dt className="text-tinta-suave">Teléfono</dt>
              <dd className="cifra font-normal">{lead.telefono ?? "—"}</dd>
              <dt className="text-tinta-suave">Motivo</dt>
              <dd>{lead.motivo ?? "—"}</dd>
              {datos.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-tinta-suave">{CAMPO_DATOS[k] ?? k}</dt>
                  <dd>{valor(v)}</dd>
                </div>
              ))}
            </dl>
          </Tarjeta>
        )}
        {cita && (
          <Tarjeta titulo="Cita">
            <p className="text-sm first-letter:uppercase">{fechaLarga(cita.inicio, zona)}</p>
            <p className="mt-1 text-sm text-tinta-suave">{cita.titulo}</p>
            <p className="mt-2 text-xs text-tinta-suave">Estado: {cita.estado}</p>
          </Tarjeta>
        )}
      </div>

      <Tarjeta titulo="Transcripción">
        {llamada.transcripcion ? (
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{llamada.transcripcion}</pre>
        ) : (
          <p className="text-sm text-tinta-suave">Esta llamada no tiene transcripción.</p>
        )}
      </Tarjeta>
    </div>
  );
}
