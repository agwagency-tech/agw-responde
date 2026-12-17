import Link from "next/link";
import { exigirAdmin } from "@/lib/auth/admin";
import { hayClaveSecreta } from "@/lib/supabase/admin";
import { Tarjeta } from "@/components/ui";
import { Aviso } from "@/components/formulario";
import { FormularioEmpresa } from "./FormularioEmpresa";

export default async function NuevaEmpresaPage() {
  await exigirAdmin();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin" className="text-sm text-marca-700 hover:underline">← Volver a clientes</Link>
      <h2 className="text-xl font-semibold">Nueva empresa</h2>
      <Tarjeta>
        {hayClaveSecreta() ? (
          <FormularioEmpresa />
        ) : (
          <Aviso tipo="error" texto="Falta SUPABASE_SECRET_KEY en el entorno: sin ella no se pueden dar altas." />
        )}
      </Tarjeta>
      <p className="text-sm text-tinta-suave">
        Después de crearla podrás invitar a su usuario y conectar Cal.com desde su ficha.
      </p>
    </div>
  );
}
