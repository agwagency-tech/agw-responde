import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sin Cache Components: el portal es privado y por usuario; todo se renderiza
  // en cada petición. Más simple de mantener para un solo operador.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
