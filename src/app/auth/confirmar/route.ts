import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const TIPOS = ["invite", "recovery"] as const;
type Tipo = (typeof TIPOS)[number];

/**
 * Destino del enlace de invitación. Canjea el token_hash por una sesión y
 * manda a elegir contraseña. El destino es fijo: no se acepta ?next= (evita redirecciones abiertas).
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const tipo = request.nextUrl.searchParams.get("type");
  const destino = request.nextUrl.clone();
  destino.search = "";

  if (tokenHash && TIPOS.includes(tipo as Tipo)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo as Tipo });
    if (!error) {
      destino.pathname = "/login/nueva-contrasena";
      return NextResponse.redirect(destino);
    }
  }

  destino.pathname = "/login";
  destino.searchParams.set("error", "enlace");
  return NextResponse.redirect(destino);
}
