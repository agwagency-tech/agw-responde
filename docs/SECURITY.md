# AGW Responde: seguridad

## Quién entra

| Actor | Cómo se identifica | Qué puede hacer |
| --- | --- | --- |
| Usuario de un cliente (`owner`, `staff`) | Supabase Auth, email y contraseña. Las cuentas las crea AGW | Leer los datos de su empresa en `/panel`. No escribe nada |
| Admin de AGW (`agw_admins`) | Supabase Auth | Leer todas las empresas en `/admin` y dar altas (empresa, invitación de usuario, Cal.com) |
| Proveedor de voz (ElevenLabs) | Firma del webhook (`ELEVENLABS_WEBHOOK_SECRET`) | Enviar eventos de fin de llamada |
| Herramientas del agente (`consultar_huecos`, `reservar_cita`) | Cabecera `x-agw-tools-secret` = `VOICE_TOOLS_SECRET` (guardada como Secret en ElevenLabs), comparada en tiempo constante | Consultar huecos y reservar para la empresa de ese agente. El `agente_id` lo pone ElevenLabs con la variable `system__agent_id`, no el modelo |
| Servidor (secret key) | `SUPABASE_SECRET_KEY` (`sb_secret_…`), solo en el servidor | Escribir llamadas, leads, citas y eventos; altas del admin desde `src/services/altas.ts` tras `exigirAdmin()` |

## Reglas

1. **La empresa nunca viene de la petición.** En el portal sale de la sesión (`lib/auth/sesion.ts`); en las rutas de voz, del `voice_agent_id` del agente que llama. Nunca de un parámetro, un cuerpo o la URL.
2. **El aislamiento lo impone la base de datos.** RLS en todas las tablas con `empresa_id`; el filtro por empresa en el código se suma a RLS, no la sustituye.
3. **Usuarios autenticados: solo lectura.** Las escrituras las hace el servidor con la secret key, que nunca llega al navegador (`import "server-only"`). Las únicas acciones que escriben son las server actions de `src/app/admin/actions.ts`, y todas empiezan por `exigirAdmin()` y validan con zod.
4. **`proxy.ts` protege `/panel` y `/admin`**, pero cada página vuelve a comprobar la sesión y el rol: el proxy no es la única barrera.
5. **Webhooks:** firma verificada antes de parsear el cuerpo, procesamiento idempotente por `evento_id` y error registrado, nunca devuelto con detalle. En `/api/voice/webhook` la firma es `ElevenLabs-Signature: t=<unix>,v0=<HMAC-SHA256 de "t.cuerpo">` con `ELEVENLABS_WEBHOOK_SECRET`, y se rechaza si tiene más de 30 minutos. El proxy de sesión no pasa por `/api/voice/`.
6. **Entradas:** todo lo que entra por `src/app/api` se valida con zod antes de llegar a `services`.
7. **Secretos:** solo en `.env.local` y en Vercel, leídos a través de `src/config/env.ts`. Los errores muestran el nombre de la variable, nunca su valor.
8. **Avisos por email:** van solo a los usuarios de la empresa. En fisio no llevan el motivo de la llamada (puede tener datos de salud); el detalle se ve en el portal tras iniciar sesión. Lo que dicta quien llama se escapa antes de meterlo en el HTML.
9. **Errores al usuario:** mensajes genéricos. El detalle va al log del servidor sin datos personales.

## Claves de terceros (Cal.com y las que vengan)

- El admin pega la API key de Cal.com en `/admin/empresas/[id]`. Viaja por HTTPS a una server action y se guarda **cifrada en Supabase Vault** con `calcom_guardar_clave`.
- La tabla `integraciones_calcom` solo guarda el id del secreto, nunca la clave. Solo la ve un admin (RLS).
- `calcom_guardar_clave` y `calcom_leer_clave` son `security definer` con `search_path=''` y solo las puede ejecutar `service_role`. Un usuario autenticado que las llame recibe `insufficient_privilege` (lo prueba `supabase/tests/rls.sql`).
- La clave nunca se devuelve al navegador ni aparece en logs ni en mensajes de error.
- Comprobado (18-dic-2026) con `npm run build`: el código que llega al navegador no contiene la secret key, ninguna clave de Cal.com ni las funciones de Vault.

## Red, servidores y cabeceras

- No hay servidor propio: Vercel sirve la app y Supabase la base de datos, los dos gestionados y solo por HTTPS. No hay SSH, puertos ni cortafuegos que administrar. La puerta de entrada real son las **cuentas** de GitHub, Vercel, Supabase, Resend, Cal.com, ElevenLabs y el registrador del dominio: todas con doble factor.
- `next.config.ts` envía cabeceras de seguridad en todas las rutas: CSP mínima (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y HSTS.
- Inyección SQL: todo acceso pasa por el constructor de consultas de supabase-js o por `rpc` con parámetros con nombre. Prohibido SQL concatenado y filtros `.or()`/`.filter()` con texto del usuario.

## Límites de peticiones

- Login, invitaciones y recuperación: los límites de Supabase Auth. Ojo: el login pasa por una server action, así que Supabase ve la IP de Vercel, no la del usuario.
- Rutas de voz (`/api/voice/*`): límite por agente y regla del cortafuegos de Vercel antes de tener clientes.

## Datos personales (RGPD)

- AGW es **encargado del tratamiento**; cada cliente es responsable. Cada cliente firma un contrato de encargo (DPA) antes de activar el número.
- Subencargados: Supabase (UE), Vercel, ElevenLabs, Cal.com y el proveedor de telefonía. La lista se mantiene en `PROVEEDORES.md`.
- El agente avisa al inicio de la llamada de que es un asistente virtual y de que la llamada se transcribe.
- Minimización: solo nombre, teléfono, motivo y los campos del sector. Sin datos de salud, ni siquiera en fisioterapia.
- Transcripciones: 90 días y desactivables por empresa.
- Derecho de supresión: borrar la llamada y sus leads; ver `DATABASE.md`.

## Pendiente

- Purga automática de transcripciones a los 90 días.
- Doble factor para los admins de AGW.
- Activar en Supabase Auth la protección de contraseñas filtradas (aviso del asesor de seguridad).
- Regla de límite de peticiones en el cortafuegos de Vercel para `POST /login` y `/api/voice/*`.
- Registro de accesos de admin a datos de clientes.
- Revisión de los términos de ElevenLabs sobre uso de las conversaciones para entrenar modelos.
