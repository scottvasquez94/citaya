// Código de cancelación (D-009): 8 caracteres de letras mayúsculas y números,
// sin los que se confunden al dictarlo (0, O, 1, I, L). Generado con
// crypto.randomInt, para que no se pueda adivinar (RN-015). La base de datos
// impide que se repita (T-004).
import { randomInt } from "node:crypto";

const SIMBOLOS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LARGO = 8;

export function generarCodigo(): string {
  let codigo = "";
  for (let i = 0; i < LARGO; i++) codigo += SIMBOLOS[randomInt(SIMBOLOS.length)];
  return codigo;
}

const FORMATO = /^[A-HJKMNP-Z2-9]{8}$/;

/**
 * Lo que escribe el paciente → código normalizado, o null si no puede ser un
 * código. Quita espacios y guiones y pasa a mayúsculas: "k7mq-2xpa" → "K7MQ2XPA".
 */
export function normalizarCodigo(texto: string): string | null {
  const codigo = texto.replace(/[\s-]+/g, "").toUpperCase();
  return FORMATO.test(codigo) ? codigo : null;
}
