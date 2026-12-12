// Catálogo de mensajes de error (09): código → texto para el usuario.
export const MENSAJES = {
  ESPACIO_TOMADO: "Ese horario ya fue tomado. Elija otro.",
  ESPACIO_NO_DISPONIBLE: "Ese horario ya no está disponible. Elija otro.",
  ANTICIPACION_INSUFICIENTE:
    "Por la web, las citas se reservan con al menos 1 hora de anticipación. Elija otro horario o llame al consultorio.",
  ESPACIO_INICIADO: "Ese horario ya empezó. No se puede reservar.",
  LIMITE_DIARIO: "Este documento ya tiene 2 citas ese día. No se puede reservar una tercera.",
  CODIGO_NO_VALIDO: "El código no es válido. Revíselo o llame al consultorio.",
  CITA_YA_CANCELADA: "Esta cita ya fue cancelada.",
  CITA_INICIADA: "La cita ya empezó. No se puede cancelar.",
} as const;

export type CodigoMensaje = keyof typeof MENSAJES;

export function esCodigoMensaje(valor: unknown): valor is CodigoMensaje {
  return typeof valor === "string" && Object.hasOwn(MENSAJES, valor);
}
