import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  const { data: empresas, error } = await supabase
    .from("empresas")
    .select("id, nombre, sector, plan, minutos_incluidos")
    .order("nombre");

  if (error) {
    return <p className="text-sm text-rojo-700">No se pudieron cargar los clientes.</p>;
  }

  return (
    <div className="overflow-hidden rounded-card border border-borde bg-superficie">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left text-tinta-suave">
          <tr>
            <th className="px-4 py-3 font-medium">Cliente</th>
            <th className="px-4 py-3 font-medium">Sector</th>
            <th className="px-4 py-3 font-medium">Plan</th>
            <th className="px-4 py-3 text-right font-medium">Minutos incluidos</th>
          </tr>
        </thead>
        <tbody>
          {empresas.map((e) => (
            <tr key={e.id} className="border-t border-borde">
              <td className="px-4 py-3 font-medium">{e.nombre}</td>
              <td className="px-4 py-3">{e.sector}</td>
              <td className="px-4 py-3">{e.plan}</td>
              <td className="cifra px-4 py-3 text-right">{e.minutos_incluidos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
