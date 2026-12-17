# AGW Responde: seguridad

## Quién entra

| Actor | Cómo se identifica | Qué puede hacer |
| --- | --- | --- |
| Usuario de un cliente (`owner`, `staff`) | Supabase Auth, email y contraseña. Las cuentas las crea AGW | Leer los datos de su empresa en `/panel`. No escribe nada |
| Admin de AGW (`agw_admins`) | Supabase Auth | Leer todas las empresas en `/admin` |
| Proveedor de voz (ElevenLabs) | Firma del webhook (`ELEVENLABS_WEBHOOK_SECRET`) | Enviar eventos de fin de llamada |
| Herramientas del agente (`get_slots`, `create_booking`) | Secreto compartido (`VOICE_TOOLS_SECRET`) | Consultar huecos y reservar para la empresa de ese agente |
| Servidor (service role) | `SUPABASE_SERVICE_ROLE_KEY`, solo en el servidor | Escribir llamadas, leads, citas y eventos |

## Reglas

1. **La empresa nunca viene de la petición.** En el portal sale de la sesión (`lib/auth/sesion.ts`); en las rutas de voz, del `voice_agent_id` del agente que llama. Nunca de un parámetro, un cuerpo o la URL.
2. **El aislamiento lo impone la base de datos.** RLS en todas las tablas con `empresa_id`; el filtro por empresa en el código se suma a RLS, no la sustituye.
3. **Usuarios autenticados: solo lectura.** Las escrituras las hace el servidor con el service role, que nunca llega al navegador (`import "server-only"`).
4. **`proxy.ts` protege `/panel` y `/admin`**, pero cada página vuelve a comprobar la sesión y el rol: el proxy no es la única barrera.
5. **Webhooks:** firma verificada antes de leer el cuerpo, procesamiento idempotente por `evento_id` y error registrado, nunca devuelto con detalle.
6. **Entradas:** todo lo que entra por `src/app/api` se valida con zod antes de llegar a `services`.
7. **Secretos:** solo en `.env.local` y en Vercel, leídos a través de `src/config/env.ts`. Los errores muestran el nombre de la variable, nunca su valor.
8. **Errores al usuario:** mensajes genéricos. El detalle va al log del servidor sin datos personales.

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
- Registro de accesos de admin a datos de clientes.
- Revisión de los términos de ElevenLabs sobre uso de las conversaciones para entrenar modelos.
