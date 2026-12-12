// T-049 · Lo que hace "Registrar médico" (P-12), sin Next.js.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ErrorMedico } from "../../../medicos/reglas";
import { registrarMedico } from "../../../medicos/servicios";
import type { EstadoMedico } from "./estado";

export { ESTADO_INICIAL_MEDICO, type EstadoMedico } from "./estado";
export { resumenHorarios } from "./formato-horarios";

/** Catálogo de 09 (Q-030). */
const ERRORES: Record<ErrorMedico, NonNullable<EstadoMedico["error"]>> = {
  MEDICO_NOMBRE_OBLIGATORIO: { campo: "nombre", mensaje: "Escriba el nombre del médico." },
  MEDICO_NOMBRE_LONGITUD: { campo: "nombre", mensaje: "El nombre debe tener de 2 a 100 caracteres." },
  MEDICO_ESPECIALIDAD_LARGA: { campo: "especialidad", mensaje: "La especialidad puede tener hasta 60 caracteres." },
};

export async function procesarRegistroMedico(bd: SupabaseClient, formulario: FormData): Promise<EstadoMedico> {
  const texto = (campo: string) => {
    const v = formulario.get(campo);
    return typeof v === "string" ? v : "";
  };
  const valores = { nombre: texto("nombre"), especialidad: texto("especialidad") };
  const r = await registrarMedico(bd, valores);
  if (!r.ok) return { valores, error: ERRORES[r.error] };
  return { valores: { nombre: "", especialidad: "" }, registrado: { id: r.valor.id, nombre: r.valor.nombre } };
}
