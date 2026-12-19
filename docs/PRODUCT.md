# AGW Responde: producto (PRD)

Versión 0.1, 17 de diciembre de 2026. Si algo de este documento choca con `ARCHITECTURE.md`, manda este en el qué y aquel en el cómo.

## Qué es

Una recepcionista de voz con IA que atiende las llamadas que una pyme de Mallorca hoy pierde (fuera de horario o cuando nadie coge), las convierte en un lead o una cita y deja registro de cada una en un portal que el cliente puede consultar.

## Para quién

| Sector | Quién paga | Qué se pierde hoy | Qué hace el agente |
| --- | --- | --- | --- |
| Inmobiliarias pequeñas y medianas | Dueño o responsable de oficina | Propietarios que llaman para vender o alquilar y compradores fuera de horario | Toma el lead (operación, zona, tipo de inmueble) y agenda la visita o la valoración |
| Fisioterapeutas | Dueño de la clínica | Pacientes que llaman mientras se está tratando a otro | Agenda o mueve la cita. Nunca pregunta ni guarda datos de salud |
| Talleres | Dueño o jefe de taller | Llamadas con las manos ocupadas | Toma el recado (matrícula, modelo, motivo) y agenda la entrada |

Idiomas: español primero; inglés y alemán según lo que pida cada cliente. Catalán, pendiente de validar con ElevenLabs.

## Qué problema resuelve y cómo se mide

El cliente compra llamadas recuperadas, no minutos. Una llamada es **recuperada** cuando venía desviada (fuera de horario o sin contestar) y terminó en lead o cita.

Métricas que ve el cliente: llamadas atendidas, recuperadas, leads, citas y minutos consumidos frente a los incluidos en su plan.

Métricas internas de AGW: MRR, clientes activos, bajas, margen por cliente (precio frente a coste de voz) y errores de webhook.

## Planes (sin IVA)

| Plan | Cuota | Minutos incluidos | Setup |
| --- | --- | --- | --- |
| Starter | 149 €/mes | 300 | 1.500 € |
| Growth | 249 €/mes | 600 | 2.000 € |
| Business | 399 €/mes | 1.200 | 2.500 € |

Minuto extra: 0,25 €. El setup se cobra siempre; en los pilotos se paga en dos partes (500 € a la firma y 1.000 € el día 30). El retorno se revisa con el cliente, pero no se promete en el contrato.

## Qué incluye la versión actual

- Portal del cliente (solo lectura): métricas del mes, calendario de citas, historial de llamadas con resumen y transcripción, y su plan con el consumo.
- Panel de AGW: clientes, consumo, última llamada y errores de webhook.
- Login con email y contraseña. Las cuentas las crea AGW.

## Qué viene después (por orden)

1. Núcleo de voz: webhook de fin de llamada, herramientas `consultar_huecos` y `reservar_cita` con Cal.com (hecho, V2) y aviso al cliente por email (hecho, V3).
2. Alta de empresas y usuarios desde el panel de AGW.
3. Informe semanal por empresa.
4. Cobro con Stripe.

## Qué se queda fuera

- Llamadas salientes, campañas o recordatorios por teléfono.
- WhatsApp, chat web o cualquier canal que no sea la voz.
- Integración con CRMs o software de gestión del sector (Inmovilla, programas de clínica o de taller).
- Datos de salud, historiales o cualquier dato que no haga falta para el motivo de la llamada.
- Que el cliente edite el agente o el prompt por su cuenta: lo cambia AGW y queda versionado en `prompts/`.
- Autoservicio (registro y pago sin hablar con AGW).
- Grabar el audio de la llamada en nuestra base de datos.

Cualquier funcionalidad nueva que no esté en "Qué viene después" se discute antes de escribir código.
