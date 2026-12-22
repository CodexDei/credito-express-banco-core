// Manual de la API en formato OpenAPI 2.0, el que acepta Power Platform.
export function crearOpenApi(host: string) {
  const error = {
    type: "object",
    properties: { ticketId: { type: "string" }, error: { type: "string" } },
  };

  return {
    swagger: "2.0",
    info: { title: "Credito Express API", description: "Evalua solicitudes de credito", version: "1.0.0" },
    host,
    basePath: "/",
    schemes: ["https"],
    consumes: ["application/json"],
    produces: ["application/json"],
    paths: {
      "/api/credit/process": {
        post: {
          operationId: "ProcesarCredito",
          summary: "Procesar credito",
          description: "Calcula el score y el estado de una solicitud",
          parameters: [
            {
              name: "body",
              in: "body",
              required: true,
              schema: {
                type: "object",
                required: ["ticketId", "dni", "monto"],
                properties: {
                  ticketId: { type: "string" },
                  dni: { type: "string" },
                  monto: { type: "number" },
                  callbackUrl: { type: "string" },
                },
              },
            },
          ],
          responses: {
            "200": {
              description: "Resultado",
              schema: {
                type: "object",
                properties: {
                  ticketId: { type: "string" },
                  score: { type: "number" },
                  finalStatus: { type: "string" },
                },
              },
            },
            "400": { description: "Datos invalidos", schema: error },
            "500": { description: "Error simulado", schema: error },
          },
        },
      },
    },
  };
}
