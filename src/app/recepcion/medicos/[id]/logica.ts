// T-050 y T-051 · Lo que hacen los formularios de P-13 y P-14, sin Next.js.
import type { SupabaseClient } from "@supabase/supabase-js";
import { esFechaValida } from "../../../../compartido/hora-lima";
import type { Enviador } from "../../../../correos/enviador";
import { formatearHora, medicoConArticulo } from "../../../../correos/formato";
import type { ErrorHorario, ErrorQuitarFecha } from "../../../../medicos/reglas";
import { nombreDeMedico, quitarFecha, registrarHorario, revisarQuitarFecha } from "../../../../medicos/servicios";
import type { Aviso } from "../../aviso";
import { DIAS } from "../formato-horarios";
import type { EstadoFicha } from "./estado";

export { ESTADO_INICIAL_FICHA, type EstadoFicha } from "./estado";

/** Catálogo de 09. */
const ERROR_HORARIO: Record<ErrorHorario, string> = {
  HORARIO_FUERA_DEL_CONSULTORIO: "El horario debe estar de lunes a sábado, entre las 8:00 y las 18:00.",
  HORARIO_NO_MEDIA_HORA: "El horario debe empezar y terminar en hora exacta o media hora (:00 o :30).",
  HORARIO_INICIO_MAYOR: "La hora de fin debe ser posterior a la de inicio.",
};

export function mensajeQuitarFecha(error: ErrorQuitarFecha, medico: string): string {
  switch (error) {
    case "FECHA_PASADA":
      return "No se puede quitar el horario de una fecha que ya pasó.";
    case "FECHA_YA_QUITADA":
      return `El horario de ${medico} ya fue quitado ese día.`;
    case "MEDICO_NO_ATIENDE":
      return `${medicoConArticulo(medico, true)} no atiende ese día.`; // Q-031
  }
}

const texto = (f: FormData, campo: string) => {
  const v = f.get(campo);
  return typeof v === "string" ? v : "";
};

/** US-010 · Agregar un horario semanal. */
export async function procesarAgregarHorario(bd: SupabaseClient, medicoId: string, f: FormData): Promise<EstadoFicha> {
  const r = await registrarHorario(bd, medicoId, {
    dia_semana: Number(texto(f, "dia_semana")),
    hora_inicio: texto(f, "hora_inicio"),
    hora_fin: texto(f, "hora_fin"),
  });
  if (r.ok) return { exito: "Horario agregado. Sus espacios ya aparecen para los próximos 30 días." };
  if (r.error === "HORARIO_CRUZADO") {
    const { cruce } = r as { cruce: { dia_semana: number; hora_inicio: string; hora_fin: string } };
    const medico = await nombreDeMedico(bd, medicoId);
    return {
      errorHorario: `Se cruza con otro horario de ${medico} el ${DIAS[cruce.dia_semana]}: ${formatearHora(cruce.hora_inicio)} a ${formatearHora(cruce.hora_fin)}.`,
    };
  }
  return { errorHorario: ERROR_HORARIO[r.error] };
}

/** US-011 · Elegir la fecha que se quita: si se puede, a P-14. */
export async function procesarElegirFecha(bd: SupabaseClient, medicoId: string, f: FormData, ahora: Date): Promise<EstadoFicha> {
  const fecha = texto(f, "fecha");
  if (!esFechaValida(fecha)) return { errorFecha: "Elija una fecha." };
  const r = await revisarQuitarFecha(bd, medicoId, fecha, ahora);
  if (!r.ok) return { errorFecha: mensajeQuitarFecha(r.error, await nombreDeMedico(bd, medicoId)) };
  return { ir: `/recepcion/medicos/${medicoId}/quitar?fecha=${fecha}` };
}

/** T-051 · Confirmar en P-14: quita la fecha y vuelve a P-13 con el aviso. */
export async function procesarConfirmarQuitar(
  bd: SupabaseClient,
  enviador: Enviador,
  medicoId: string,
  fecha: string,
  ahora: Date,
): Promise<{ ir: string; aviso: Aviso }> {
  const ir = `/recepcion/medicos/${medicoId}`;
  if (!esFechaValida(fecha)) return { ir, aviso: { tipo: "error", texto: "Elija una fecha." } };
  const r = await quitarFecha(bd, enviador, medicoId, fecha, ahora);
  if (!r.ok) return { ir, aviso: { tipo: "error", texto: mensajeQuitarFecha(r.error, await nombreDeMedico(bd, medicoId)) } };
  return { ir, aviso: { tipo: "fecha_quitada", canceladas: r.valor.canceladas, sinCorreo: r.valor.correosNoEnviados } };
}
