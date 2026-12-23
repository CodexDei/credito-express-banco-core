# Sistema de Evaluación de Crédito Express - Banco Core

MVP para que un asesor solicite créditos de libre inversión y reciba una evaluación de riesgo.

## Estado de la entrega

| Componente | Estado |
|---|---|
| SharePoint: `Clientes_DB` y `Solicitudes_Credito` | Listo |
| API en Cloudflare Workers | Listo, publicada y probada |
| Conector personalizado `CreditoExpress` | Listo, probado con respuesta 200 |
| Flujo A: generación del folio | Listo, probado |
| Flujo B: recepción del resultado | Listo, probado |
| App de Power Apps | Pendiente |

## Arquitectura

1. La app guarda la solicitud en SharePoint con `Patch`.
2. El Flujo A genera el folio (`CR-2026-001`) a partir del ID del elemento, que es único.
3. La app llama a la API mediante el conector.
4. La API valida, espera de 6 a 10 segundos, calcula el score y avisa el resultado a `callbackUrl`.
5. El Flujo B actualiza la solicitud en SharePoint.

## API

- URL: `https://api.credito-123.workers.dev`
- Endpoint: `POST /api/credit/process`
- OpenAPI 2.0: `GET /openapi.json`

Entrada (`callbackUrl` es opcional):

```json
{ "ticketId": "1", "dni": "12345679", "monto": 10000, "callbackUrl": "https://..." }
```

Salida:

```json
{ "ticketId": "1", "score": 73, "finalStatus": "Aprobado" }
```

### Reglas

- El DNI debe ser numérico y el monto, mayor que cero. Si no, responde 400.
- Monto mayor a 50.000: riesgo alto, resta 40 puntos.
- Suma par de los dígitos del DNI: resta 20 puntos.
- DNI de más de 8 dígitos: aprobado automático.
- Si coinciden riesgo alto y DNI largo: Observado, para revisión de una persona.
- En los demás casos: desde 70, Aprobado; de 40 a 69, Observado; menos de 40, Rechazado.
- El 1% de las solicitudes falla a propósito con HTTP 500 y un mensaje JSON.

El reto no define los cortes ni los 40 puntos: son decisiones de diseño.

### Ejecutar en local

```
cd api
npm install
npx cf dev
npm test -- run
```

## Limitaciones

La API no tiene autenticación porque es un MVP con datos ficticios. En producción se protegería con OAuth o una clave de API.
