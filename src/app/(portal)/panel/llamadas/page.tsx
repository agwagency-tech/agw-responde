import Link from "next/link";
import { exigirCliente } from "@/lib/auth/cliente";
import { listarLlamadas, TAM_PAGINA } from "@/services/panel";
import { EnlaceBoton, ErrorCarga, EtiquetaResultado, Vacio } from "@/components/ui";
import { duracion, fechaCorta, hora } from "@/lib/formato";
import { Constants } from "@/lib/supabase/database.types";

type Resultado = (typeof Constants.public.Enums.resultado_llamada)[number];
const RESULTADOS = Constants.public.Enums.resultado_llamada;

function enlace(params: { resultado?: string; recuperadas?: boolean; pagina?: number }) {
  const q = new URLSearchParams();
  if (params.resultado) q.set("resultado", params.resultado);
  if (params.recuperadas) q.set("recuperadas", "1");
  if (params.pagina && params.pagina > 1) q.set("pagina", String(params.pagina));
  const s = q.toString();
  return s ? `/panel/llamadas?${s}` : "/panel/llamadas";
}

export default async function LlamadasPage({ searchParams }: PageProps<"/panel/llamadas">) {
  const empresa = await exigirCliente();
  const zona = empresa.zona_horaria;
  const sp = await searchParams;
  const resultado = RESULTADOS.includes(sp.resultado as Resultado) ? (sp.resultado as Resultado) : undefined;
  const soloRecuperadas = sp.recuperadas === "1";
  const pagina = Math.max(1, Number.parseInt(String(sp.pagina ?? "1"), 10) || 1);

  const { llamadas, total, error } = await listarLlamadas(empresa.id, { resultado, soloRecuperadas, pagina });
  const paginas = Math.max(1, Math.ceil(total / TAM_PAGINA));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <EnlaceBoton href={enlace({})} activo={!resultado && !soloRecuperadas}>Todas</EnlaceBoton>
        <EnlaceBoton href={enlace({ recuperadas: true })} activo={soloRecuperadas && !resultado}>Recuperadas</EnlaceBoton>
        {RESULTADOS.map((r) => (
          <EnlaceBoton key={r} href={enlace({ resultado: r })} activo={resultado === r}>
            <EtiquetaTexto r={r} />
          </EnlaceBoton>
        ))}
      </div>

      {error && <ErrorCarga />}

      <div className="overflow-x-auto rounded-card border border-borde bg-superficie">
        {llamadas.length === 0 ? (
          <Vacio texto="No hay llamadas con este filtro." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-tinta-suave">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Resultado</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Resumen</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Teléfono</th>
                <th className="px-4 py-3 text-right font-medium">Duración</th>
              </tr>
            </thead>
            <tbody>
              {llamadas.map((l) => (
                <tr key={l.id} className="border-t border-borde hover:bg-marca-50">
                  <td className="cifra whitespace-nowrap px-4 py-3 font-normal">
                    <Link href={`/panel/llamadas/${l.id}`} className="block">
                      {fechaCorta(l.inicio, zona)} · {hora(l.inicio, zona)}
                      {l.fuera_de_horario && <span className="font-sans text-xs text-tinta-suave max-sm:block sm:ml-2">fuera de horario</span>}
                    </Link>
                  </td>
                  <td className="px-4 py-3"><EtiquetaResultado resultado={l.resultado} /></td>
                  <td className="hidden max-w-xs truncate px-4 py-3 sm:table-cell xl:max-w-md">
                    <Link href={`/panel/llamadas/${l.id}`} className="hover:text-marca-700">{l.resumen ?? "—"}</Link>
                  </td>
                  <td className="cifra hidden whitespace-nowrap px-4 py-3 font-normal lg:table-cell">{l.telefono_llamante ?? "—"}</td>
                  <td className="cifra px-4 py-3 text-right font-normal">{duracion(l.duracion_s)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {paginas > 1 && (
        <div className="flex items-center justify-between text-sm text-tinta-suave">
          <span>
            Página <span className="cifra">{pagina}</span> de <span className="cifra">{paginas}</span> · <span className="cifra">{total}</span> llamadas
          </span>
          <div className="flex gap-2">
            {pagina > 1 && <EnlaceBoton href={enlace({ resultado, recuperadas: soloRecuperadas, pagina: pagina - 1 })}>Anterior</EnlaceBoton>}
            {pagina < paginas && <EnlaceBoton href={enlace({ resultado, recuperadas: soloRecuperadas, pagina: pagina + 1 })}>Siguiente</EnlaceBoton>}
          </div>
        </div>
      )}
    </div>
  );
}

function EtiquetaTexto({ r }: { r: string }) {
  const t: Record<string, string> = { cita: "Citas", lead: "Leads", info: "Información", transferida: "Transferidas", colgada: "Colgadas" };
  return <>{t[r] ?? r}</>;
}
