// Reglas de la parte `citas` (07): funciones puras, sin base de datos.
// Reciben `ahora` como parámetro (D-010).
import { ahoraLima, inicioDeEspacio } from "../compartido/hora-lima";

/** Por dónde se reserva: la web (paciente) o la recepción (recepcionista). */
export type Canal = "web" | "recepcion";

const PLAZO_DIAS = 30; // RN-009
const DIA_MS = 24 * 60 * 60 * 1000;

/** Días entre dos fechas AAAA-MM-DD (b − a). Valida el formato de las dos. */
function diasEntre(a: string, b: string): number {
  // inicioDeEspacio valida la fecha; a la misma hora, la diferencia son días exactos.
  return Math.round((inicioDeEspacio(b, "00:00").getTime() - inicioDeEspacio(a, "00:00").getTime()) / DIA_MS);
}

/**
 * RN-009: la fecha está dentro de los próximos 30 días, contando desde hoy
 * (día de Lima de `ahora`). Hoy cuenta; el día 30 también (con hoy = 11/12,
 * el último día es el 10/01). Una fecha pasada está fuera.
 */
export function dentroDelPlazo(fecha: string, ahora: Date): boolean {
  const dias = diasEntre(ahoraLima(ahora).fecha, fecha);
  return dias >= 0 && dias <= PLAZO_DIAS;
}

/** RN-009: último día que se puede reservar (hoy + 30 días, en Lima). */
export function ultimoDiaDelPlazo(ahora: Date): string {
  const hoy = inicioDeEspacio(ahoraLima(ahora).fecha, "00:00");
  return ahoraLima(new Date(hoy.getTime() + PLAZO_DIAS * DIA_MS)).fecha;
}

const ANTICIPACION_WEB_MS = 60 * 60 * 1000; // RN-010: 1 hora

/** "10:00:00" (de la base) → "10:00"; cualquier otro formato se valida aparte. */
const sinSegundos = (hora: string) => (/^\d{2}:\d{2}:00$/.test(hora) ? hora.slice(0, 5) : hora);

/** Instante en que empieza el espacio de una fecha y hora de Lima. */
export const inicioDe = (fecha: string, hora: string) => inicioDeEspacio(fecha, sinSegundos(hora));

/**
 * RN-010: por la web, faltan al menos 1 hora para el inicio del espacio.
 * Con exactamente 1 hora, cumple. No vale para la recepcionista (RN-021).
 */
export function cumpleAnticipacion(fecha: string, hora: string, ahora: Date): boolean {
  return inicioDe(fecha, hora).getTime() - ahora.getTime() >= ANTICIPACION_WEB_MS;
}

/**
 * RN-021 (y RN-016): el espacio todavía no empezó. Si su hora de inicio ya
 * llegó (en punto) o pasó, empezó.
 */
export function noEmpezo(fecha: string, hora: string, ahora: Date): boolean {
  return inicioDe(fecha, hora).getTime() > ahora.getTime();
}

const PLAZO_CANCELACION_MS = 2 * 60 * 60 * 1000; // RN-014: 2 horas

/** RN-014: el paciente cancela por la web hasta 2 horas antes del inicio (con 2 horas exactas, sí). */
export function puedeCancelarPaciente(fecha: string, hora: string, ahora: Date): boolean {
  return inicioDe(fecha, hora).getTime() - ahora.getTime() >= PLAZO_CANCELACION_MS;
}

/** El espacio se puede reservar ahora por ese canal: RN-010 (web) o RN-021 (recepción). */
export function reservableAhora(fecha: string, hora: string, ahora: Date, canal: Canal): boolean {
  return canal === "web" ? cumpleAnticipacion(fecha, hora, ahora) : noEmpezo(fecha, hora, ahora);
}

// ── Datos del paciente ──────────────────────────────────────────────────────

export type TipoDocumento = "DNI" | "CE";

/** Datos de quien recibe la atención (RN-012). Sin datos de salud (RN-019). */
export type DatosPaciente = {
  nombre: string;
  tipo_documento: TipoDocumento;
  numero_documento: string;
  telefono: string;
  correo: string;
};

export type CampoPaciente = keyof DatosPaciente;

export type ErrorPaciente =
  | "DATO_OBLIGATORIO"
  | "NOMBRE_LONGITUD" // Q-033
  | "DNI_INVALIDO"
  | "CE_INVALIDO"
  | "TELEFONO_INVALIDO"
  | "CORREO_INVALIDO";

export type ErrorDeCampo = { campo: CampoPaciente; error: ErrorPaciente };

export type ResultadoPaciente =
  | { ok: true; valor: DatosPaciente }
  | { ok: false; errores: ErrorDeCampo[] };

const DNI = /^\d{8}$/;
const CE = /^[A-Z0-9]{9,12}$/;
const TELEFONO = /^\+?[\d ]+$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * RN-012 (BORRADOR por Q-002), Q-019, Q-026, D-013:
 * - nombre: obligatorio, de 2 a 100 caracteres;
 * - tipo de documento: DNI o CE;
 * - número: sin espacios y en mayúsculas; DNI de 8 números, CE de 9 a 12
 *   letras o números;
 * - teléfono: de 7 a 15 números, con espacios y "+" al inicio;
 * - correo: con formato válido.
 * Devuelve todos los errores, en el orden del formulario (P-03).
 */
export function validarDatosPaciente(datos: DatosPaciente): ResultadoPaciente {
  const nombre = datos.nombre.trim();
  const tipo = datos.tipo_documento;
  const numero = datos.numero_documento.replace(/\s+/g, "").toUpperCase();
  const telefono = datos.telefono.trim();
  const correo = datos.correo.trim();
  const errores: ErrorDeCampo[] = [];
  const error = (campo: CampoPaciente, e: ErrorPaciente) => errores.push({ campo, error: e });

  const largoNombre = Array.from(nombre).length;
  if (nombre === "") error("nombre", "DATO_OBLIGATORIO");
  else if (largoNombre < 2 || largoNombre > 100) error("nombre", "NOMBRE_LONGITUD");

  const tipoValido = tipo === "DNI" || tipo === "CE";
  if (!tipoValido) error("tipo_documento", "DATO_OBLIGATORIO");

  if (numero === "") error("numero_documento", "DATO_OBLIGATORIO");
  else if (tipo === "DNI" && !DNI.test(numero)) error("numero_documento", "DNI_INVALIDO");
  else if (tipo === "CE" && !CE.test(numero)) error("numero_documento", "CE_INVALIDO");

  const digitos = telefono.replace(/\D/g, "").length;
  if (telefono === "") error("telefono", "DATO_OBLIGATORIO");
  else if (!TELEFONO.test(telefono) || digitos < 7 || digitos > 15) error("telefono", "TELEFONO_INVALIDO");

  if (correo === "") error("correo", "DATO_OBLIGATORIO");
  else if (!CORREO.test(correo)) error("correo", "CORREO_INVALIDO");

  if (errores.length > 0) return { ok: false, errores };
  return { ok: true, valor: { nombre, tipo_documento: tipo, numero_documento: numero, telefono, correo } };
}
