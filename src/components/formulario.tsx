/** Piezas de formulario con la marca. Sirven en componentes de servidor y de cliente. */

export const claseCampo =
  "rounded-base border border-borde bg-superficie px-3 py-2 text-base font-normal sm:text-sm outline-none focus:border-marca-600 focus:ring-2 focus:ring-marca-100";

export function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {etiqueta}
      {children}
    </label>
  );
}

export function Aviso({ tipo, texto }: { tipo: "ok" | "error"; texto: string }) {
  const estilo = tipo === "ok" ? "bg-marca-100 text-marca-900" : "bg-rojo-100 text-rojo-700";
  return (
    <p role={tipo === "error" ? "alert" : "status"} className={`rounded-base px-3 py-2 text-sm ${estilo}`}>
      {texto}
    </p>
  );
}

export function BotonEnviar({ enviando, texto, textoEnviando }: { enviando: boolean; texto: string; textoEnviando: string }) {
  return (
    <button
      type="submit"
      disabled={enviando}
      className="rounded-base bg-marca-700 px-4 py-2 text-sm font-medium text-white hover:bg-marca-900 disabled:opacity-60"
    >
      {enviando ? textoEnviando : texto}
    </button>
  );
}

export type EstadoFormulario = { tipo: "ok" | "error"; texto: string } | null;
