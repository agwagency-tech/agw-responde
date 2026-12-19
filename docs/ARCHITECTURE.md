# AGW Voice: arquitectura

Recepcionista de voz con IA para pymes de Mallorca. Atiende las llamadas que hoy se pierden (fuera de horario o cuando nadie coge), las convierte en un lead o una cita y deja registro de cada una.

Versión 0.4, del 17 de diciembre de 2026 (E1: altas desde /admin). Alcance: piloto con tres sectores (inmobiliarias, fisioterapeutas y talleres) y portal v0 antes de la primera firma.

## Decisiones

| Decisión | Motivo |
| --- | --- |
| TypeScript con Next.js (App Router) y despliegue en Vercel | Un solo lenguaje y un solo despliegue para la API, el portal y el panel de administración. |
| Supabase (Postgres con RLS) | Multiempresa. El aislamiento entre clientes lo impone la base de datos, no la interfaz. |
| ElevenLabs Agents para la voz, detrás de una interfaz `VoiceProvider` | Si falla en la validación o sube de precio, cambiar a Retell es escribir otro adaptador. |
| Cal.com para disponibilidad y reservas | Ya resuelve horarios, duración, antelación y solapamientos, y conecta el Google Calendar del cliente sin que AGW tenga que verificar una app en Google. |
| Sin n8n, sin Redis, sin Docker y sin base vectorial | No hacen falta con este volumen. Cada pieza sin uso es mantenimiento para un único operador. |
| Los prompts y las FAQ se versionan en el repositorio | Cada cambio del agente queda revisado y se puede deshacer. |

## Estructura

★ = necesario antes de la primera firma. Lo que no lleva ★ se construye durante el piloto.

```
agw-voice/
├─ src/
│  ├─ app/
│  │  ├─ api/
│  │  │  ├─ voice/webhook/route.ts        ★ evento de fin de llamada → registro
│  │  │  ├─ voice/tools/huecos/route.ts   ★ herramienta consultar_huecos (hecho, V2)
│  │  │  └─ voice/tools/reservar/route.ts ★ herramienta reservar_cita (hecho, V2)
│  │  ├─ login/                             autenticación (Supabase Auth)
│  │  ├─ (portal)/                          portal del cliente: llamadas, citas, minutos, plan
│  │  └─ admin/                             panel de AGW: clientes, consumo, errores, margen
│  ├─ components/                         piezas de interfaz compartidas (estructura, navegación, marca)
│  ├─ proxy.ts                            refresca la sesión y protege /panel y /admin (Next 16: antes middleware)
│  ├─ services/                           lógica de negocio; no conoce HTTP
│  │  ├─ voice/provider.ts                ★ interfaz VoiceProvider y tipos comunes
│  │  ├─ voice/elevenlabs.ts              ★ adaptador: firma, parseo, normalización
│  │  ├─ calcom.ts                        ★ cliente de Cal.com: comprobar, buscarHuecos, crearReserva (+ reschedule/cancel después)
│  │  ├─ agenda.ts                        ★ huecos y reservas para el agente: empresa por agente, textos en español, guarda la cita (V2)
│  │  ├─ calls.ts                         ★ registrar llamada, calcular fuera_de_horario, crear lead (hecho, V1)
│  │  ├─ consumo.ts                       ★ minutos del mes: avisos al 80 % y al 100 % (hecho, V4)
│  │  └─ notify.ts                        ★ aviso al cliente por email con cada lead o cita (hecho, V3: Resend por fetch)
│  ├─ lib/
│  │  ├─ supabase/                        ★ cliente de servidor (service role) y cliente de usuario; tipos generados
│  │  ├─ validation/                      ★ esquemas zod de cada payload de entrada
│  │  ├─ horario.ts                       ★ ¿fuera de horario? según empresas.horario y su zona
│  │  ├─ errors.ts                        ★ errores tipados y respuestas seguras al agente
│  │  └─ auth/                              sesión, roles y empresa del usuario
│  └─ config/env.ts                       ★ variables de entorno validadas al arrancar
├─ prompts/
│  ├─ fisio/                            ★ misma estructura que inmobiliaria
│  ├─ taller/                           ★ misma estructura que inmobiliaria
│  └─ inmobiliaria/
│     ├─ system.md                        ★ comportamiento, límites y derivación
│     ├─ faq.template.md                  ★ plantilla que rellena cada cliente
│     └─ CHANGELOG.md                     ★ qué cambió en cada versión del prompt
├─ supabase/
│  ├─ migrations/                         ★ esquema y políticas RLS
│  ├─ seed.sql                            ★ empresas de demostración (una por sector)
│  └─ tests/rls.sql                         un usuario no ve otra empresa (SQL, se deshace al terminar)
├─ tests/
│  ├─ webhook.test.ts                     ★ idempotencia y firma inválida
│  ├─ booking.test.ts                     ★ sin cita confirmada si Cal.com falla
│  └─ agent-cases/                        ★ 20 llamadas de prueba con su resultado esperado
├─ scripts/
│  └─ weekly-report.ts                    ★ informe semanal por empresa
├─ public/brand/                          logo (dial verde) para fondo claro y fondo verde
└─ docs/
   ├─ ARCHITECTURE.md
   ├─ brand/brand-kit.svg                 paleta, tipografía y reglas de marca
   ├─ SETUP.md                            ★ cuentas, variables, número y desvío
   └─ ONBOARDING-CLIENTE.md               ★ pasos para dar de alta un cliente
```

Regla de capas: `app/api` valida la entrada y llama a `services`. `services` usa `lib` y nunca importa nada de `app`. Ningún servicio fuera de `services/voice/` importa código de ElevenLabs.

## Flujo de una llamada

1. El cliente desvía a nuestro número español (Twilio/SIP) las llamadas que no atiende o que entran fuera de horario.
2. El agente de ElevenLabs avisa de que es un asistente virtual y atiende la llamada con el prompt y las FAQ de esa empresa.
3. Si la persona quiere una cita, el agente llama a `consultar_huecos` (`/api/voice/tools/huecos`). La API identifica la empresa por el id del agente y consulta Cal.com. Devuelve hasta 6 huecos (3 por día) con su texto en español y su `inicio` exacto.
4. Con el hueco elegido, el agente llama a `reservar_cita` (`/api/voice/tools/reservar`). El agente solo confirma la cita cuando Cal.com devuelve el `uid` de la reserva; la cita se guarda en `citas` con ese uid y el id de la conversación (`proveedor_call_id`). Si Cal.com falla, el agente toma nota y dice que el equipo confirmará.
5. Al colgar, ElevenLabs envía el evento de fin de llamada al webhook. La API comprueba la firma, guarda el evento en `eventos_webhook` (idempotente por id del proveedor), registra la llamada y enlaza las citas de esa conversación con la llamada y su lead (resultado `cita`).
6. Se revisan los minutos del mes: al cruzar el 80 % y el 100 % del plan se avisa por email al cliente y al personal de AGW, una vez por mes y umbral (`avisos_consumo`). El exceso (minutos × `precio_exceso_eur`) lo calcula la vista `consumo_mensual`.
7. Si hay lead o cita nuevos, se avisa por email a los usuarios de la empresa (Resend). Un reintento del webhook no reenvía el aviso. Si el envío falla, solo queda en el log.

## Datos (mínimo para el piloto)

| Tabla | Campos clave |
| --- | --- |
| `empresas` | id, nombre, sector (`inmobiliaria`, `fisio`, `taller`), zona_horaria, horario (jsonb), calcom_event_type_id, voice_agent_id, telefono_desvio, plan, minutos_incluidos, precio_exceso_eur, ciclo_inicio |
| `usuarios_empresa` | user_id, empresa_id, rol (`owner`, `staff`, `agw_admin`) |
| `llamadas` | id, empresa_id, proveedor_call_id (único), inicio, duracion_s, duracion_facturable_s, motivo_desvio (`fuera_horario`, `sin_contestar`, `desconocido`), fuera_de_horario, recuperada, resultado (`lead`, `cita`, `info`, `transferida`, `colgada`), resumen, transcripcion (nullable), idioma |
| `leads` | id, empresa_id, llamada_id, nombre, telefono, motivo, datos (jsonb validado con zod según el sector) |
| `citas` | id, empresa_id, llamada_id, lead_id, cita_externa_id (uid de Cal.com, único), proveedor_call_id, inicio, fin, estado |
| `eventos_webhook` | id, proveedor, evento_id (único), payload, procesado_en, error |
| `integraciones_calcom` | empresa_id, secreto_id (API key cifrada en Supabase Vault), estado (`ok`, `error`), ultimo_error, comprobado_en. Solo la lee el admin; la key solo la descifra el servidor con `calcom_leer_clave` |

Todas las tablas con `empresa_id` llevan RLS: un usuario solo lee las filas de su empresa, y `agw_admin` las lee todas. Las rutas de voz usan el service role y deducen la empresa del agente que llama, nunca de un dato que diga quien llama.

Vista `consumo_mensual`: minutos facturables por empresa y ciclo, para métricas, plan y admin.

Llamada "recuperada": desviada (fuera de horario o sin contestar) y terminada en lead o cita.

Llamada "fuera de horario": se calcula con `empresas.horario` en la zona horaria de la empresa, no con la hora del desvío.

## Reglas que no se rompen

- No se confirma ninguna cita sin el `uid` de Cal.com. Ante un error, el agente toma el recado.
- Webhooks: firma verificada, procesamiento idempotente y error registrado en `eventos_webhook.error`.
- Transcripciones: se informa al inicio de la llamada, la retención es de 90 días y se pueden desactivar por empresa (`transcripcion = null`).
- Sin datos de salud ni datos que no hagan falta para el motivo de la llamada.
- Los secretos solo viven en variables de entorno (Vercel) y nunca en el repositorio.

## Variables de entorno

`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_ANON_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_WEBHOOK_SECRET`, `VOICE_TOOLS_SECRET` (comparte la API con las herramientas del agente), `APP_URL` (URL pública del portal, destino de las invitaciones), `NOTIFY_EMAIL_API_KEY`. La API key de Cal.com no es una variable: hay una por empresa y vive en Supabase Vault.

Altas (E1): `/admin/empresas/nueva` crea la empresa; desde su ficha se invita al usuario (email de Supabase con la plantilla "Invite user" apuntando a `{{ .RedirectTo }}/auth/confirmar?token_hash={{ .TokenHash }}&type=invite`) y se conecta Cal.com. Todo con la secret key, detrás de `exigirAdmin()`.

## Qué se recicla de agw-responde

La marca y el diseño visual, el modelo multiempresa con RLS, la tabla de eventos con idempotencia y `citas.cita_externa_id`. El código no se reutiliza.

## Pendiente

- Validar ElevenLabs en español e inglés (2 h, con los casos de `tests/agent-cases/`) antes de programar encima.
- Webhook post-call fijado en `lib/validation/elevenlabs.ts` (V1). Herramientas del agente en `lib/validation/herramientas.ts` (V2).
- Pedir el número fijo español.
