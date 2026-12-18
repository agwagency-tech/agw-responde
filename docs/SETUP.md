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

Las de voz (`ELEVENLABS_*`, `VOICE_TOOLS_SECRET`) y email (`NOTIFY_EMAIL_API_KEY`) se añaden con el núcleo de voz.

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
