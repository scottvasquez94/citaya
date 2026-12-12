// Textos de los correos al paciente.
// El texto del correo de cancelación es provisional: 09-ui-spec no lo define
// y T-033 solo pide "la fecha y la hora". Se ajusta cuando se defina.
import type { Correo } from "./enviador";
import { formatearFecha, formatearHora } from "./formato";

export type DatosCorreoCita = {
  nombre: string;
  correo: string;
  medico: string;
  fecha: string; // AAAA-MM-DD
  hora_inicio: string; // HH:MM o HH:MM:SS
};

/** RN-018: correo de cancelación, sin importar quién canceló. */
export function correoCancelacion(cita: DatosCorreoCita): Correo {
  const cuando = `el ${formatearFecha(cita.fecha)} a las ${formatearHora(cita.hora_inicio)}`;
  return {
    para: cita.correo,
    asunto: "CitaYa: su cita fue cancelada",
    texto:
      `Hola, ${cita.nombre}:\n\n` +
      `Su cita con ${cita.medico} ${cuando} fue cancelada.\n\n` +
      "Si desea otra cita, puede reservarla en CitaYa o llamar al consultorio.\n",
  };
}

/**
 * RN-013: correo de confirmación, con la cita y el código de cancelación.
 * Texto provisional, como el de cancelación (09 no lo define).
 */
export function correoConfirmacion(cita: DatosCorreoCita & { codigo_cancelacion: string }): Correo {
  const cuando = `el ${formatearFecha(cita.fecha)} a las ${formatearHora(cita.hora_inicio)}`;
  return {
    para: cita.correo,
    asunto: "CitaYa: su cita está reservada",
    texto:
      `Hola, ${cita.nombre}:\n\n` +
      `Su cita con ${cita.medico} ${cuando} está reservada.\n\n` +
      `Su código de cancelación es: ${cita.codigo_cancelacion}\n` +
      "Con este código puede cancelar la cita en CitaYa hasta 2 horas antes. " +
      "Si faltan menos de 2 horas, llame al consultorio.\n",
  };
}
