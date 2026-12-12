// Estado del flujo "Cancelar mi cita" (P-05 → P-06 → P-07). Sin dependencias
// del servidor: lo importa también el formulario del navegador.
export type CitaMostrada = { medico: string; fecha: string; hora_inicio: string; nombre: string };

export type EstadoCancelar =
  | { paso: "codigo"; codigo: string; error?: string } // P-05
  | { paso: "confirmar"; codigo: string; cita: CitaMostrada; plazoVencido: boolean } // P-06
  | { paso: "cancelada"; cita: CitaMostrada; correoEnviado: boolean }; // P-07

export const ESTADO_INICIAL_CANCELAR: EstadoCancelar = { paso: "codigo", codigo: "" };
