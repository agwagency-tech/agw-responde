# AGW Responde

Recepcionista de voz con IA para pymes de Mallorca (inmobiliarias, fisioterapeutas y talleres), con portal para el cliente y panel de AGW. Arquitectura y modelo de datos: `docs/ARCHITECTURE.md`. Léelo antes de cambiar el esquema o añadir una carpeta.

@AGENTS.md

## Reglas que no se rompen
- `src/app/api` valida la entrada y llama a `src/services`. `services` nunca importa de `app`.
- Solo `src/services/voice/` conoce ElevenLabs.
- La empresa se deduce de la sesión o del agente de voz, nunca de un parámetro de la petición ni de la URL.
- Toda tabla con `empresa_id` lleva RLS y un test que lo demuestra.
- No se confirma una cita sin el `uid` de Cal.com.
- Sin datos de salud. Sin secretos en el código: solo en `.env.local` y en Vercel.
- Variables de entorno siempre a través de `src/config/env.ts`, nunca `process.env` suelto.
- Textos de la interfaz en español.

## Comandos
- `npm run check`: tipos, lint y tests. Debe pasar antes de dar una tarea por terminada.
- `npm run dev`: servidor local.
- `supabase start` / `supabase db reset`: base local con migraciones y seed.

## Forma de trabajar
- Empieza cada fase con un plan y espera el visto bueno.
- Una fase por rama. Commits pequeños.
- No añadas dependencias sin preguntar.
- Migraciones: un archivo por cambio en `supabase/migrations/`. Mientras no haya clientes reales se aplican directamente en el proyecto de Supabase
  (con el MCP) tras enseñar el SQL. Desde el primer cliente: primero en local y nunca destructivas sin confirmación.
- Datos demo: empresas con id `00000000-0000-0000-0000-00000000000x`. Se borran antes del primer cliente real.
- Tras cambiar el esquema: `supabase/tests/rls.sql` debe terminar en "RLS OK" y hay que regenerar `src/lib/supabase/database.types.ts`.
- Portal v0: login, admin sencillo y panel del cliente con calendario, historial de llamadas, métricas y plan. El cliente solo lee. El admin da altas (empresa, usuario, Cal.com) con la secret key desde `src/services/altas.ts`, siempre tras `exigirAdmin()`.
