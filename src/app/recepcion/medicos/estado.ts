// Estado del formulario "Registrar médico" (P-12). Sin dependencias del servidor.
export type EstadoMedico = {
  valores: { nombre: string; especialidad: string };
  error?: { campo: "nombre" | "especialidad"; mensaje: string };
  registrado?: { id: string; nombre: string };
};

export const ESTADO_INICIAL_MEDICO: EstadoMedico = { valores: { nombre: "", especialidad: "" } };
