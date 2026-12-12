// Reglas de la parte `medicos` (07): funciones puras, sin base de datos.
import { ahoraLima } from "../compartido/hora-lima";
import { exito, fallo, type Resultado } from "../compartido/resultado";

export type DatosMedico = { nombre: string; especialidad?: string | null };
export type MedicoValido = { nombre: string; especialidad: string | null };

export type ErrorMedico =
  | "MEDICO_NOMBRE_OBLIGATORIO"
  | "MEDICO_NOMBRE_LONGITUD"
  | "MEDICO_ESPECIALIDAD_LARGA";

const NOMBRE_MIN = 2;
const NOMBRE_MAX = 100;
const ESPECIALIDAD_MAX = 60;

/** Cuenta caracteres, no unidades de UTF-16 ("Á" cuenta como uno). */
const largo = (texto: string) => Array.from(texto).length;

/**
 * US-009, Q-024, Q-030: nombre completo obligatorio, de 2 a 100 caracteres;
 * especialidad opcional, hasta 60. Quita los espacios de los extremos; una
 * especialidad vacía queda como null.
 */
export function validarMedico(datos: DatosMedico): Resultado<MedicoValido, ErrorMedico> {
  const nombre = datos.nombre.trim();
  const especialidad = datos.especialidad?.trim() || null;

  if (nombre === "") return fallo("MEDICO_NOMBRE_OBLIGATORIO");
  if (largo(nombre) < NOMBRE_MIN || largo(nombre) > NOMBRE_MAX) {
    return fallo("MEDICO_NOMBRE_LONGITUD");
  }
  if (especialidad !== null && largo(especialidad) > ESPECIALIDAD_MAX) {
    return fallo("MEDICO_ESPECIALIDAD_LARGA");
  }
  return exito({ nombre, especialidad });
}

// ── Horarios de atención ────────────────────────────────────────────────────

/** Un horario semanal. dia_semana: 1 = lunes … 6 = sábado (7 = domingo). */
export type DatosHorario = { dia_semana: number; hora_inicio: string; hora_fin: string };

export type ErrorHorario =
  | "HORARIO_FUERA_DEL_CONSULTORIO"
  | "HORARIO_NO_MEDIA_HORA"
  | "HORARIO_INICIO_MAYOR";

const APERTURA = 8 * 60; // 8:00
const CIERRE = 18 * 60; // 18:00
// "HH:MM" del formulario o "HH:MM:00" de la base de datos (tipo time).
const FORMATO_HORA = /^([01]\d|2[0-3]):([0-5]\d)(?::00)?$/;

/**
 * Minutos desde las 0:00 de una hora "HH:MM" (o "HH:MM:00", como la devuelve
 * la base de datos). Una hora mal escrita, o con segundos, es un error del
 * programa (el formulario siempre envía HH:MM), no del usuario.
 */
export function aMinutos(hora: string): number {
  const partes = FORMATO_HORA.exec(hora);
  if (!partes) throw new Error(`Hora inválida (se espera HH:MM): ${hora}`);
  return Number(partes[1]) * 60 + Number(partes[2]);
}

/**
 * Valida un horario semanal, en este orden (se informa el primer error):
 * 1. RN-002: de lunes a sábado, entre las 8:00 y las 18:00.
 * 2. RN-003: empieza y termina en hora exacta o media hora (:00 o :30).
 * 3. RN-003: el fin va después del inicio.
 * Los cruces con otros horarios del médico (RN-004) se revisan aparte, porque
 * necesitan los horarios que ya tiene.
 */
export function validarHorario(datos: DatosHorario): Resultado<DatosHorario, ErrorHorario> {
  const inicio = aMinutos(datos.hora_inicio);
  const fin = aMinutos(datos.hora_fin);

  const diaValido = Number.isInteger(datos.dia_semana) && datos.dia_semana >= 1 && datos.dia_semana <= 6;
  if (!diaValido || inicio < APERTURA || fin > CIERRE) {
    return fallo("HORARIO_FUERA_DEL_CONSULTORIO");
  }
  if (inicio % 30 !== 0 || fin % 30 !== 0) return fallo("HORARIO_NO_MEDIA_HORA");
  if (fin <= inicio) return fallo("HORARIO_INICIO_MAYOR");
  return exito({ ...datos });
}

/** Un horario de un médico concreto (el que se registra o uno que ya tiene). */
export type HorarioDeMedico = DatosHorario & { medico_id: string };

export type ResultadoCruce<H extends HorarioDeMedico> =
  | { ok: true; valor: H }
  | { ok: false; error: "HORARIO_CRUZADO"; cruce: HorarioDeMedico };

/**
 * RN-004: un horario no se cruza con otro del mismo médico el mismo día de la
 * semana. Dos horarios se cruzan si comparten algún espacio de 30 minutos
 * (RN-001); los que solo se tocan (8:00–12:00 y 12:00–14:00) no se cruzan.
 * Si se cruza, devuelve el primer horario con el que choca, para el mensaje
 * "Se cruza con otro horario de <médico> el <día>: <inicio> a <fin>." (09).
 */
export function validarSinCruces<H extends HorarioDeMedico>(
  nuevo: H,
  existentes: readonly HorarioDeMedico[],
): ResultadoCruce<H> {
  const inicio = aMinutos(nuevo.hora_inicio);
  const fin = aMinutos(nuevo.hora_fin);
  const cruce = existentes.find(
    (h) =>
      h.medico_id === nuevo.medico_id &&
      h.dia_semana === nuevo.dia_semana &&
      inicio < aMinutos(h.hora_fin) &&
      aMinutos(h.hora_inicio) < fin,
  );
  return cruce ? { ok: false, error: "HORARIO_CRUZADO", cruce } : { ok: true, valor: nuevo };
}

// ── Espacios de un médico en una fecha ──────────────────────────────────────

const DURACION_ESPACIO = 30; // RN-001: minutos
const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Día de la semana de una fecha AAAA-MM-DD: 1 = lunes … 7 = domingo. */
export function diaSemana(fecha: string): number {
  const partes = FORMATO_FECHA.exec(fecha);
  if (!partes) throw new Error(`Fecha inválida (se espera AAAA-MM-DD): ${fecha}`);
  const d = new Date(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])));
  if (d.toISOString().slice(0, 10) !== fecha) throw new Error(`Fecha inexistente: ${fecha}`);
  const dia = d.getUTCDay();
  return dia === 0 ? 7 : dia;
}

const aHora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

/**
 * RN-001: espacios de 30 minutos ("HH:MM", en orden) de los horarios de ese
 * día de la semana. RN-005: ninguno si la fecha está quitada.
 * `horarios` son los del médico (pueden traer otros días: se filtran).
 */
export function calcularEspacios(
  horarios: readonly DatosHorario[],
  fecha: string,
  fechaQuitada: boolean,
): string[] {
  const dia = diaSemana(fecha);
  if (fechaQuitada) return [];

  const espacios: number[] = [];
  for (const h of horarios.filter((h) => h.dia_semana === dia)) {
    const fin = aMinutos(h.hora_fin);
    for (let m = aMinutos(h.hora_inicio); m + DURACION_ESPACIO <= fin; m += DURACION_ESPACIO) {
      espacios.push(m);
    }
  }
  return espacios.sort((a, b) => a - b).map(aHora);
}

// ── Quitar el horario de una fecha ──────────────────────────────────────────

export type ErrorQuitarFecha = "FECHA_PASADA" | "MEDICO_NO_ATIENDE" | "FECHA_YA_QUITADA";

/**
 * RN-005: se quita el horario de una fecha concreta solo si:
 * 1. es hoy o una fecha futura (hoy = día de Lima de `ahora`, D-010; hoy se
 *    puede quitar a cualquier hora, Q-020: RN-006 decide qué citas cancelar);
 * 2. el médico tiene horario ese día de la semana (09, P-13);
 * 3. no se quitó antes (también lo impide la base de datos, T-057).
 * Devuelve la fecha si se puede quitar.
 */
export function validarQuitarFecha(
  fecha: string,
  ahora: Date,
  horariosDelMedico: readonly DatosHorario[],
  fechasYaQuitadas: readonly string[],
): Resultado<string, ErrorQuitarFecha> {
  const dia = diaSemana(fecha); // valida el formato
  const hoy = ahoraLima(ahora).fecha;

  if (fecha < hoy) return fallo("FECHA_PASADA"); // AAAA-MM-DD se ordena como texto
  if (!horariosDelMedico.some((h) => h.dia_semana === dia)) return fallo("MEDICO_NO_ATIENDE");
  if (fechasYaQuitadas.includes(fecha)) return fallo("FECHA_YA_QUITADA");
  return exito(fecha);
}
