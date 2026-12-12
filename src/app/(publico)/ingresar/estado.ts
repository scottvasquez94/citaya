// Estado del formulario de P-08. Sin dependencias del servidor.
export type EstadoIngresar = { usuario: string; error: boolean };
export const ESTADO_INICIAL_INGRESAR: EstadoIngresar = { usuario: "", error: false };
