import { expect, it } from "vite-plus/test";
import { calcularRiesgo } from "../src/riesgo.ts";

it.each([
  ["12345679", 10000, "Aprobado"],
  ["12345678", 10000, "Observado"],
  ["12345679", 60000, "Rechazado"],
  ["1234567890", 10000, "Aprobado"],
  ["1234567890", 60000, "Observado"],
])("DNI %s y monto %i da %s", (dni, monto, esperado) => {
  expect(calcularRiesgo(dni, monto, 0).finalStatus).toBe(esperado);
  expect(calcularRiesgo(dni, monto, 0.999).finalStatus).toBe(esperado);
});
