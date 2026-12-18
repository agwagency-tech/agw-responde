# Puesta en marcha y despliegue

## Producción

- **URL:** https://agwresponde.com (Vercel, proyecto `agw-responde`, equipo `agwagency-tech`). `agw-responde.vercel.app` redirige aquí.
- **Despliegue:** cada fusión en `main` se publica sola. Las ramas generan una vista previa (protegida por Vercel).
- **Base de datos:** Supabase `wpdpdyawvquaowaoveww` (eu-west-1).

### Variables de entorno en Vercel (Production y Preview)

| Variable | Valor | Tipo |
| --- | --- | --- |
| `SUPABASE_URL` | `https://wpdpdyawvquaowaoveww.supabase.co` | normal |
| `SUPABASE_ANON_KEY` | clave publicable `sb_publishable_…` | normal |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` (la pone alvaro, nunca en el repo) | Sensitive |
| `APP_URL` | `https://agwresponde.com` | normal |

`ELEVENLABS_WEBHOOK_SECRET`: el secreto del webhook post-call de ElevenLabs (ver abajo). Sin ella, `/api/voice/webhook` responde 503. `ELEVENLABS_API_KEY`, `VOICE_TOOLS_SECRET` y `NOTIFY_EMAIL_API_KEY` llegan con las herramientas de Cal.com y los avisos.

### Webhook de ElevenLabs (llamadas al panel)

1. ElevenLabs → ElevenAgents → Ajustes → Webhooks → crear webhook post-call con la URL `https://agwresponde.com/api/voice/webhook` y eventos de transcripción.
2. Copiar el secreto que muestra y guardarlo en Vercel como `ELEVENLABS_WEBHOOK_SECRET` (Production). Redesplegar.
3. Activar el webhook para el workspace (o en los ajustes del agente).
4. En el agente, pestaña Análisis → recogida de datos, crear los campos `nombre`, `telefono`, `motivo`, `quiere_cita`, `fecha_preferida`, `idioma` y `resumen` (tipo texto; `resumen`: "Resumen de la llamada en español, en 1 o 2 frases, sin datos de salud"). Con esos nombres exactos se guardan en el lead. El resumen automático de ElevenLabs sale en inglés: el panel usa `resumen` si existe.
5. En `/admin/empresas/<id>`, tarjeta "Agente de voz", pegar el ID del agente (`agent_…`).
6. Probar una llamada y revisar `/admin`: si no aparece, mirar `eventos_webhook.error` en Supabase.

### Supabase Auth (Authentication → URL Configuration)

- **Site URL:** `https://agwresponde.com`
- **Redirect URLs:** `https://agwresponde.com/**` y, para desarrollo, `http://localhost:3000/**`

### Supabase Auth (Email)

- SMTP: Resend, `smtp.resend.com:465`, usuario `resend`, remitente `@agwresponde.com` (dominio verificado en Resend).
- Plantilla **Invite user**: `supabase/templates/invite.html`. El enlace usa `{{ .RedirectTo }}/auth/confirmar?token_hash={{ .TokenHash }}&type=invite`.
- Logo de los emails: bucket público `marca` de Storage, archivo `logo-email.png` (= `public/brand/logo-email.png`).

## Local

1. `cp .env.example .env.local` y rellenar (con `APP_URL=http://localhost:3000`).
2. `npm install` y `npm run dev`.
3. `npm run check` antes de abrir un PR.

## Alta de un cliente (desde /admin)

1. **Nueva empresa:** nombre, sector, plan y zona horaria.
2. En su ficha, **Invitar usuario** con el email del dueño: recibe el correo y elige su contraseña.
3. **Conectar Cal.com:** API key de su cuenta (Settings → Developer → API keys) y el enlace de reserva del evento (`cal.com/usuario/evento`).
4. El agente de voz se conecta cuando exista el núcleo de voz.

## Antes del primer cliente real

- Borrar las empresas demo (`00000000-0000-0000-0000-00000000000x`) y sus datos.
- Desde entonces, migraciones primero en local.
