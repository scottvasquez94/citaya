// Estado del formulario de P-03. Sin dependencias del servidor: lo importa
// también el formulario del navegador (formulario.tsx).
import type { CampoPaciente } from "../../../citas/reglas";

export type ValoresReserva = Record<CampoPaciente, string>;
export type ErrorMostrado = { campo: CampoPaciente; mensaje: string };

export type EstadoReserva = {
  valores: ValoresReserva;
  errores: ErrorMostrado[]; // en el orden del formulario
  general?: string; // por ejemplo, LIMITE_DIARIO
};

export const ESTADO_INICIAL: EstadoReserva = {
  valores: { nombre: "", tipo_documento: "DNI", numero_documento: "", telefono: "", correo: "" },
  errores: [],
};
