# AGW Responde: estilo de código

Objetivo: que todo parezca escrito por la misma persona. ESLint (`eslint-config-next`) y TypeScript estricto corren en `npm run check`; esto es lo que no comprueban.

## Idioma

- Dominio en español: tablas, columnas, funciones de negocio y componentes (`llamadas`, `resumenMes`, `Tarjeta`, `listarClientes`).
- Términos técnicos sin traducir cuando son el nombre del concepto: `webhook`, `provider`, `slots`, `booking`, `proxy`.
- Comentarios y textos de la interfaz en español. Los comentarios explican el porqué, no el qué.

## Nombres

| Qué | Cómo | Ejemplo |
| --- | --- | --- |
| Componentes y su archivo | PascalCase | `NavLateral.tsx` |
| Funciones, variables | camelCase, verbo para acciones | `obtenerEmpresa`, `listarClientes` |
| Constantes de etiquetas | MAYÚSCULAS | `ETIQUETA_RESULTADO` |
| Tablas y columnas | snake_case en plural para tablas | `eventos_webhook.procesado_en` |
| Migraciones | `AAAAMMDDHHMMSS_descripcion.sql` | `20261217190000_esquema_inicial.sql` |

## Estructura

- Capas: `app/api` valida y llama a `services`; `services` usa `lib` y no importa nada de `app`; solo `services/voice/` conoce ElevenLabs.
- Los servicios empiezan por `import "server-only"`.
- Importa con el alias `@/`, nunca con `../../`.
- Una función por responsabilidad; si un archivo de `services` pasa de ~300 líneas, se parte por tema.
- Variables de entorno solo a través de `src/config/env.ts`.

## TypeScript

- Sin `any` ni `as` para tapar errores de tipos. Si hace falta, se valida con zod.
- Los tipos de la base de datos salen de `database.types.ts` (`Tables<"llamadas">`, `Enums<"sector">`), no se copian a mano.
- Errores esperados (Cal.com no responde, evento duplicado) como resultado tipado; excepciones solo para lo inesperado.

## React y Next.js

- Componentes de servidor por defecto; `"use client"` solo donde haya interacción.
- Next.js 16: antes de usar una API, mira `node_modules/next/dist/docs/` (ver `AGENTS.md`). `middleware` ahora es `proxy`.
- Estilos con clases de Tailwind y los tokens de `globals.css`. Nada de CSS en línea ni hex sueltos (ver `DESIGN.md`).

## Git

- Una fase por rama, commits pequeños con mensaje en español que diga qué cambia y por qué.
- `npm run check` en verde antes de abrir un PR. CI lo vuelve a correr.
- No se añaden dependencias sin preguntar.
