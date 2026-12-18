import path from "node:path";
import type { NextConfig } from "next";

// Cabeceras de seguridad para todas las rutas. La CSP es mínima a propósito:
// bloquea que otra web meta el portal en un iframe, plugins y formularios que
// envíen a otro dominio, sin tocar los scripts de Next (eso pediría nonces).
const cabecerasSeguridad = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabecerasSeguridad }];
  },
  // Sin Cache Components: el portal es privado y por usuario; todo se renderiza
  // en cada petición. Más simple de mantener para un solo operador.
  turbopack: {
    // Fija la raíz al repo: evita que un package-lock.json suelto en la carpeta
    // de usuario confunda a Turbopack.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
