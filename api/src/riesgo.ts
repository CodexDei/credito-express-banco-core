export type EstadoFinal = "Aprobado" | "Rechazado" | "Observado";

export interface Resultado {
  score: number;
  finalStatus: EstadoFinal;
}

const MONTO_RIESGO_ALTO = 50_000;

function sumaDigitosEsPar(dni: string): boolean {
  const suma = [...dni].reduce((total, digito) => total + Number(digito), 0);
  return suma % 2 === 0;
}

// aleatorio es un número entre 0 y 1. Llega como parámetro para poder probar la función.
export function calcularRiesgo(dni: string, monto: number, aleatorio: number): Resultado {
  const riesgoAlto = monto > MONTO_RIESGO_ALTO;
  const dniLargo = dni.length > 8;

  let score = 50 + dni.length * 3 + Math.floor(aleatorio * 20);
  score -= Math.min(30, Math.round(monto / 2500));
  if (riesgoAlto) score -= 40;
  if (sumaDigitosEsPar(dni)) score -= 20;
  score = Math.max(0, Math.min(100, score));

  // Si las dos reglas chocan, decide una persona.
  if (riesgoAlto && dniLargo) return { score, finalStatus: "Observado" };
  if (dniLargo) return { score, finalStatus: "Aprobado" };
  if (score >= 70) return { score, finalStatus: "Aprobado" };
  if (score >= 40) return { score, finalStatus: "Observado" };
  return { score, finalStatus: "Rechazado" };
}
