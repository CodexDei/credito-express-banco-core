import { crearOpenApi } from "./openapi.ts";
import { calcularRiesgo } from "./riesgo.ts";

interface Solicitud {
  ticketId: string;
  dni: string;
  monto: number;
  callbackUrl?: string;
}

const PROBABILIDAD_ERROR = 0.01;

const esperar = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));

// Devuelve la solicitud si es correcta, o un texto que explica el error.
function validar(datos: unknown): Solicitud | string {
  if (typeof datos !== "object" || datos === null) return "El cuerpo debe ser un objeto JSON";
  const { ticketId, dni, monto, callbackUrl } = datos as Record<string, unknown>;

  if (typeof ticketId !== "string" || ticketId.trim() === "") return "ticketId es obligatorio";
  if (typeof dni !== "string" || !/^[0-9]+$/.test(dni)) return "dni debe ser numérico";
  if (typeof monto !== "number" || !Number.isFinite(monto)) return "monto debe ser un número";
  if (monto <= 0) return "monto debe ser mayor que cero";
  if (callbackUrl === undefined || callbackUrl === null || callbackUrl === "") {
    return { ticketId, dni, monto };
  }
  if (typeof callbackUrl !== "string" || !callbackUrl.startsWith("https://")) {
    return "callbackUrl debe empezar por https://";
  }
  return { ticketId, dni, monto, callbackUrl };
}

// Avisa el resultado al Flujo B. Si el aviso falla, la API no se cae.
async function avisar(url: string | undefined, resultado: object): Promise<void> {
  if (!url) return;
  try {
    const respuesta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(resultado),
    });
    console.log("Callback enviado", respuesta.status);
  } catch (error) {
    console.error("Callback fallido", error);
  }
}

async function procesar(request: Request): Promise<Response> {
  let datos: unknown;
  try {
    datos = await request.json();
  } catch {
    return Response.json({ error: "El cuerpo no es JSON válido" }, { status: 400 });
  }

  const solicitud = validar(datos);
  if (typeof solicitud === "string") {
    console.warn("Solicitud inválida:", solicitud);
    return Response.json({ error: solicitud }, { status: 400 });
  }

  const { ticketId, dni, monto, callbackUrl } = solicitud;
  console.log("Intento recibido", { ticketId, monto });

  await esperar(6000 + Math.random() * 4000);

  if (Math.random() < PROBABILIDAD_ERROR) {
    const error = "Error aleatorio simulado";
    console.error(error, { ticketId });
    await avisar(callbackUrl, { ticketId, score: null, finalStatus: null, error });
    return Response.json({ ticketId, error }, { status: 500 });
  }

  const resultado = { ticketId, ...calcularRiesgo(dni, monto, Math.random()) };
  console.log("Resultado", resultado);
  await avisar(callbackUrl, resultado);
  return Response.json(resultado);
}

export default {
  async fetch(request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/openapi.json" && request.method === "GET") {
      return Response.json(crearOpenApi(url.host));
    }
    if (url.pathname === "/api/credit/process") {
      if (request.method !== "POST") {
        return Response.json({ error: "Usa el método POST" }, { status: 405 });
      }
      return procesar(request);
    }
    return Response.json({ error: "Ruta no encontrada" }, { status: 404 });
  },
} satisfies ExportedHandler;
