// Ajustes del consultorio que se leen del entorno (D-008, D-013).

/**
 * D-013 · Teléfono del consultorio que ven los pacientes (Q-027). En la demo
 * es un número ficticio. Si falta el ajuste, devuelve undefined y las
 * pantallas dicen "llame al consultorio" sin número.
 */
export function telefonoConsultorio(): string | undefined {
  const telefono = process.env.TELEFONO_CONSULTORIO?.trim();
  return telefono ? telefono : undefined;
}
