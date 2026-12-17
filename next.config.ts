import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
