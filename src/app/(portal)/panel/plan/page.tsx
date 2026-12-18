import { exigirCliente } from "@/lib/auth/cliente";
import { datosPlan } from "@/services/panel";
import { BarraUso, ErrorCarga, Kpi, Tarjeta, Vacio } from "@/components/ui";
import { diaLocal, sumarMeses } from "@/lib/fechas";
import { ETIQUETA_PLAN, entero, euros, nombreMes } from "@/lib/formato";

export default async function PlanPage() {
  const empresa = await exigirCliente();
  const { empresa: datos, historico, error } = await datosPlan(empresa.id);
  if (error || !datos) return <ErrorCarga />;

  const zona = datos.zona_horaria;
  const hoy = diaLocal(new Date(), zona);
  const claveActual = `${hoy.anio}-${String(hoy.mes).padStart(2, "0")}-01`;
  const actual = historico.find((h) => h.mes === claveActual);
  const usados = actual?.minutos_usados ?? 0;
  const exceso = actual?.minutos_exceso ?? 0;
  const renovacion = sumarMeses(hoy, 1);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Kpi etiqueta="Tu plan" valor={ETIQUETA_PLAN[datos.plan] ?? datos.plan} detalle={`${entero(datos.minutos_incluidos)} minutos al mes`} />
        <Kpi
          etiqueta="Minutos usados este mes"
          valor={entero(usados)}
          detalle={exceso > 0 ? `${entero(exceso)} min de exceso` : `Quedan ${entero(Math.max(datos.minutos_incluidos - usados, 0))} min`}
        />
        <Kpi
          etiqueta="Exceso a facturar"
          valor={euros(Number(actual?.importe_exceso_eur ?? 0))}
          detalle={`${euros(Number(datos.precio_exceso_eur))} por minuto extra`}
        />
      </div>

      <Tarjeta titulo={`Consumo de ${nombreMes(hoy.anio, hoy.mes).toLowerCase()}`}>
        <BarraUso usados={usados} incluidos={datos.minutos_incluidos} />
        <p className="mt-2 text-sm text-tinta-suave">
          El contador vuelve a cero el 1 de {nombreMes(renovacion.anio, renovacion.mes).toLowerCase()}.
        </p>
      </Tarjeta>

      <Tarjeta titulo="Últimos meses">
        {historico.length === 0 ? (
          <Vacio texto="Todavía no hay consumo registrado." />
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-tinta-suave">
              <tr>
                <th className="py-2 font-medium">Mes</th>
                <th className="py-2 text-right font-medium">Llamadas</th>
                <th className="hidden py-2 text-right font-medium sm:table-cell">Recuperadas</th>
                <th className="py-2 text-right font-medium">Minutos</th>
                <th className="py-2 text-right font-medium">Exceso</th>
              </tr>
            </thead>
            <tbody>
              {historico.map((h) => {
                const [a, m] = (h.mes ?? "").split("-").map(Number);
                return (
                  <tr key={h.mes} className="border-t border-borde">
                    <td className="py-2">{a && m ? nombreMes(a, m) : h.mes}</td>
                    <td className="cifra py-2 text-right font-normal">{entero(h.llamadas ?? 0)}</td>
                    <td className="cifra hidden py-2 text-right font-normal sm:table-cell">{entero(h.recuperadas ?? 0)}</td>
                    <td className="cifra py-2 text-right font-normal">
                      {entero(h.minutos_usados ?? 0)} / {entero(h.minutos_incluidos ?? 0)}
                    </td>
                    <td className="cifra py-2 text-right font-normal">{euros(Number(h.importe_exceso_eur ?? 0))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </Tarjeta>

      <p className="text-xs text-tinta-suave">Para cambiar de plan, escríbenos y lo ajustamos para el mes siguiente.</p>
    </div>
  );
}
