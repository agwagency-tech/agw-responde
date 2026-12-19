# AGW Responde: base de datos

Postgres en Supabase (proyecto en `eu-west-1`). La fuente de verdad son las migraciones de `supabase/migrations/`; este documento explica el porqué. Si cambias el esquema, actualiza este documento en el mismo commit.

## Relaciones

```
empresas ─┬─< usuarios_empresa >── auth.users ──< agw_admins
          ├─< llamadas ─┬─< leads ─┐
          │             └─< citas <┘
          └─< eventos_webhook
```

`consumo_mensual` es una vista (no una tabla) sobre `empresas` y `llamadas`.

## Tablas

| Tabla | Para qué | Notas |
| --- | --- | --- |
| `empresas` | Un cliente de AGW | `sector`, `horario` (jsonb), `zona_horaria`, plan y precios, `voice_agent_id` (único: con él se deduce la empresa en las rutas de voz), `transcripcion_activa` |
| `usuarios_empresa` | Qué usuario ve qué empresa | Rol `owner` o `staff` |
| `agw_admins` | Personal de AGW | Ve todas las empresas |
| `llamadas` | Una llamada atendida | Única por `(proveedor, proveedor_call_id)`. `recuperada` es columna generada: no se escribe |
| `leads` | Datos de contacto que dejó quien llamó | `datos` jsonb validado con zod según el sector, nunca datos de salud |
| `citas` | Reserva confirmada | `cita_externa_id` = `uid` de Cal.com, obligatorio y único. `proveedor_call_id` = conversación de voz que la creó: el agente reserva durante la llamada, antes de que exista la fila en `llamadas`, y el webhook la enlaza después (`llamada_id`, `lead_id`) |
| `avisos_consumo` | Avisos de minutos enviados | Clave `(empresa_id, mes, umbral)` con umbral 80 o 100: cada aviso sale una vez al mes. Lo lee la empresa y el admin; solo escribe el servidor |
| `eventos_webhook` | Cada evento recibido del proveedor de voz | Único por `(proveedor, evento_id)`: garantiza la idempotencia. `error` guarda el fallo |

## Reglas

- Toda tabla con `empresa_id` tiene RLS y un caso en `supabase/tests/rls.sql`.
- Las claves foráneas compuestas `(empresa_id, llamada_id)` impiden que un lead o una cita apunten a una llamada de otra empresa. Mantenlas en tablas nuevas.
- Fechas en `timestamptz` (UTC). Los cortes por día y por mes se hacen en la zona de la empresa (`at time zone e.zona_horaria`).
- Dinero en `numeric`, nunca en `float`.
- Enumerados como tipos de Postgres (`sector`, `plan_agw`, `resultado_llamada`…). Añadir un valor es una migración.
- Un archivo de migración por cambio, con fecha en el nombre. No se edita una migración ya aplicada: se escribe otra.
- Tras cambiar el esquema: `rls.sql` tiene que terminar en "RLS OK" y hay que regenerar `src/lib/supabase/database.types.ts`.

## Retención

- Transcripciones: 90 días, y desactivables por empresa (`transcripcion_activa = false` deja `transcripcion` en null). La purga automática está pendiente.
- `eventos_webhook.payload`: se guarda recortado, sin transcripción ni resumen (`services/voice/elevenlabs.ts`), para no saltarse `transcripcion_activa`. Lleva los datos recogidos (nombre, teléfono, motivo): retención propuesta 30 días, purga pendiente.
- Al dar de baja a un cliente, se borra su empresa y todo cae en cascada (`on delete cascade`).

## Datos demo

Empresas con id `00000000-0000-0000-0000-00000000000x` en `supabase/seed.sql`. Se borran antes del primer cliente real.
