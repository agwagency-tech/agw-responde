# AGW Responde: proveedores y dependencias

Lista de servicios de terceros de los que depende el producto. Sirve para tres cosas: el registro de subencargados del RGPD, calcular el coste por cliente y responder en una revisión técnica (due diligence) qué pasa si un proveedor falla o sube de precio.

Las cuentas deben estar a nombre de AGW (no de una persona) y con el acceso guardado en el gestor de contraseñas de la empresa.

| Proveedor | Para qué | Datos personales que ve | Región | Plan de salida |
| --- | --- | --- | --- | --- |
| Supabase | Base de datos y login | Todos los del producto | UE (`eu-west-1`) | Es Postgres estándar: `pg_dump` y migraciones en el repo |
| Vercel | Hospedaje de la app y la API | Los que pasan por la API | Pendiente de fijar región UE | Next.js corre en cualquier hosting de Node |
| ElevenLabs Agents | Voz del agente | Audio y transcripción de cada llamada | Pendiente de confirmar | Interfaz `VoiceProvider`: Retell es el plan B |
| Cal.com | Disponibilidad y reservas | Nombre, teléfono y hora de la cita | Pendiente de confirmar | Capa propia en `services/calcom.ts` para pasar a Google Calendar directo |
| Telefonía (Twilio/SIP) | Número español al que se desvían las llamadas | Número de quien llama | Pendiente | Portabilidad del número |
| Email transaccional | Aviso de leads y citas al cliente | Datos del lead | Pendiente de elegir | Cualquier proveedor SMTP |
| GitHub | Código y CI | Ninguno | EE. UU. | Git es portable |

## Dependencias de código

Todas con licencia MIT o Apache 2.0 (Next.js, React, Supabase JS, zod, Tailwind, Vitest). Antes de añadir una, comprobar la licencia: nada GPL/AGPL en el código que se despliega.

## Pendiente

- Confirmar región y DPA de ElevenLabs, Cal.com y el proveedor de telefonía.
- Confirmar si ElevenLabs usa las conversaciones para entrenar sus modelos y desactivarlo.
- Pasar las cuentas que estén a nombre personal a cuentas de AGW.
