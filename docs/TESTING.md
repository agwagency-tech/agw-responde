# AGW Responde: pruebas

`npm run check` (tipos, lint y Vitest) tiene que pasar antes de dar una tarea por terminada, y CI lo corre en cada PR.

## Lo que no puede fallar nunca

Cada punto tiene, o tendrá antes de la primera firma, una prueba que lo demuestra.

| Regla | Prueba | Estado |
| --- | --- | --- |
| Un usuario no ve datos de otra empresa | `supabase/tests/rls.sql` (termina en "RLS OK") | Hecha |
| Un usuario del portal no puede escribir | `supabase/tests/rls.sql` | Hecha |
| Los cortes por día y mes usan la zona de la empresa, también en el cambio de hora | `tests/fechas.test.ts` | Hecha |
| La app no arranca con variables de entorno inválidas, y el error no muestra valores | `tests/env.test.ts` | Hecha |
| Un webhook con firma inválida o caducada se rechaza | `tests/webhook.test.ts` | Hecha |
| El mismo evento dos veces crea una sola llamada | Únicos `(proveedor, evento_id)` y `(proveedor, proveedor_call_id)` + upsert en `services/calls.ts`; prueba real con el primer evento | Parcial: falta test con base de datos |
| No se confirma una cita sin `uid` de Cal.com; si Cal.com falla, se toma el recado | `tests/agenda.test.ts` (reserva sin uid = fallo) + mensaje `SIN_AGENDA` en `services/agenda.ts` | Hecha |
| La empresa se deduce del agente, nunca de la petición | `services/calls.ts` y `services/agenda.ts` (buscan por `voice_agent_id`) | Hecha en código; falta test con base de datos |
| Huecos y reservas en la hora de la empresa, también en horario de verano | `tests/agenda.test.ts` | Hecha |
| El aviso por email no lleva datos de salud en fisio y escapa el HTML | `tests/notify.test.ts` | Hecha |
| El minuto facturable y el exceso se calculan bien | Test de `consumo_mensual` | Pendiente |
| Los avisos de minutos saltan al 80 % y al 100 %, en el mes local de la empresa | `tests/consumo.test.ts` | Hecha |

## El agente de voz

`tests/agent-cases/`: 20 llamadas de prueba por sector con su resultado esperado (lead, cita, info, transferida). Se repasan a mano antes de cambiar un prompt y antes de dar de alta a un cliente. Cada cambio de prompt se anota en `prompts/<sector>/CHANGELOG.md`.

## Cómo se escribe una prueba

- Vitest, en `tests/`, un archivo por módulo: `<modulo>.test.ts`.
- Nombre de cada caso en español y como frase: "una llamada a las 23:30 UTC ya es el día siguiente en Madrid".
- Fechas fijas en la prueba (`new Date("2026-12-17T…Z")`), nunca la hora actual.
- Los servicios externos (ElevenLabs, Cal.com, email) se sustituyen por dobles; las pruebas no llaman a internet.
- Un bug arreglado lleva su prueba en el mismo commit.

## Qué no se prueba (de momento)

Pantallas del portal de extremo a extremo. Se revisan a mano en local con el usuario demo, en escritorio y a 375 px de ancho.
