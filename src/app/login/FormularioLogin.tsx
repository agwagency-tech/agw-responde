"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoLogin } from "./actions";

const inicial: EstadoLogin = { error: null };

export function FormularioLogin() {
  const [estado, accion, enviando] = useActionState(iniciarSesion, inicial);
  return (
    <form action={accion} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-base border border-borde bg-superficie px-3 py-2 text-base font-normal outline-none sm:text-sm focus:border-marca-600 focus:ring-2 focus:ring-marca-100"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Contraseña
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-base border border-borde bg-superficie px-3 py-2 text-base font-normal outline-none sm:text-sm focus:border-marca-600 focus:ring-2 focus:ring-marca-100"
        />
      </label>
      {estado.error && (
        <p role="alert" className="rounded-base bg-rojo-100 px-3 py-2 text-sm text-rojo-700">
          {estado.error}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="rounded-base bg-marca-700 px-4 py-2 font-medium text-white hover:bg-marca-900 disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
