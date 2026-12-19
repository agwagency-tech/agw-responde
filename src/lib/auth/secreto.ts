import { createHash, timingSafeEqual } from "node:crypto";

/** Compara un secreto recibido con el esperado en tiempo constante. */
export function secretoValido(recibido: string | null, esperado: string): boolean {
  if (!recibido) return false;
  const a = createHash("sha256").update(recibido).digest();
  const b = createHash("sha256").update(esperado).digest();
  return timingSafeEqual(a, b);
}
