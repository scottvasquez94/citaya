// Estado de los formularios de P-13. Sin dependencias del servidor.
export type EstadoFicha = {
  exito?: string; // "Horario agregado…"
  errorHorario?: string; // arriba del formulario de horarios
  errorFecha?: string; // arriba del formulario de quitar fecha
  ir?: string; // a P-14
};
export const ESTADO_INICIAL_FICHA: EstadoFicha = {};
