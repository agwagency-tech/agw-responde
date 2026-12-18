import Link from "next/link";
import { exigirAdmin } from "@/lib/auth/admin";
import { DIAS_ERRORES, listarClientes } from "@/services/admin";
import { ErrorCarga, Kpi, Vacio } from "@/components/ui";
import { ETIQUETA_PLAN, ETIQUETA_SECTOR, entero, fechaCorta, hora } from "@/lib/formato";

export default async function AdminPage() {
  await exigirAdmin();
  const { clientes, erroresSinEmpresa, error } = await listarClientes();

  const totalLlamadas = clientes.reduce((s, c) => s + c.llamadasMes, 0);
  const totalRecuperadas = clientes.reduce((s, c) => s + c.recuperadasMes, 0);
  const totalErrores = clientes.reduce((s, c) => s + c.erroresWebhook, 0) + erroresSinEmpresa;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Clientes</h2>
        <Link href="/admin/empresas/nueva" className="rounded-base bg-marca-700 px-4 py-2 text-sm font-medium text-white hover:bg-marca-900">
          Nueva empresa
        </Link>
      </div>
      {error && <ErrorCarga />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Clientes" valor={entero(clientes.length)} />
        <Kpi etiqueta="Llamadas este mes" valor={entero(totalLlamadas)} />
        <Kpi etiqueta="Recuperadas este mes" valor={entero(totalRecuperadas)} />
        <Kpi etiqueta={`Errores de webhook (${DIAS_ERRORES} días)`} valor={entero(totalErrores)} detalle={erroresSinEmpresa ? `${erroresSinEmpresa} sin empresa identificada` : undefined} />
      </div>

      <div className="overflow-x-auto rounded-card border border-borde bg-superficie">
        {clientes.length === 0 ? (
          <Vacio texto="No hay clientes todavía." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-tinta-suave">
              <tr>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Sector</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Plan</th>
                <th className="px-4 py-3 text-right font-medium">Minutos</th>
                <th className="px-4 py-3 text-right font-medium">Recuperadas</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Última llamada</th>
                <th className="px-4 py-3 text-right font-medium">Errores</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => {
                const pct = c.minutos_incluidos > 0 ? c.minutosMes / c.minutos_incluidos : 0;
                const colorMin = c.excesoMes > 0 ? "text-rojo-700" : pct >= 0.8 ? "text-ambar-700" : "";
                return (
                  <tr key={c.id} className="border-t border-borde hover:bg-marca-50">
                    <td className="px-4 py-3 font-medium">
                      <Link href={`/admin/empresas/${c.id}`} className="hover:text-marca-700">{c.nombre}</Link>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">{ETIQUETA_SECTOR[c.sector] ?? c.sector}</td>
                    <td className="hidden px-4 py-3 sm:table-cell">{ETIQUETA_PLAN[c.plan] ?? c.plan}</td>
                    <td className={`cifra px-4 py-3 text-right font-normal ${colorMin}`}>
                      {entero(c.minutosMes)} / {entero(c.minutos_incluidos)}
                    </td>
                    <td className="cifra px-4 py-3 text-right font-normal">{entero(c.recuperadasMes)}</td>
                    <td className="cifra hidden whitespace-nowrap px-4 py-3 font-normal lg:table-cell">
                      {c.ultimaLlamada ? `${fechaCorta(c.ultimaLlamada, c.zona_horaria)} · ${hora(c.ultimaLlamada, c.zona_horaria)}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {c.erroresWebhook > 0 ? (
                        <span className="cifra rounded-full bg-rojo-100 px-2 py-0.5 text-xs text-rojo-700">{c.erroresWebhook}</span>
                      ) : (
                        <span className="cifra text-tinta-suave">0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
