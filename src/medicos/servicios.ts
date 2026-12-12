// Servicios de la parte `medicos` (07): aplican las reglas y usan la base de
// datos. Reciben el cliente de Supabase del servidor (llave service_role).
import type { SupabaseClient } from "@supabase/supabase-js";
import { sinDatosPersonales } from "../compartido/registro";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { exito, fallo, type Resultado } from "../compartido/resultado";
import type { Enviador } from "../correos/enviador";
import { correoCancelacion } from "../correos/plantillas";
import {
  calcularEspacios,
  diaSemana,
  validarHorario,
  validarMedico,
  validarQuitarFecha,
  validarSinCruces,
  type DatosHorario,
  type DatosMedico,
  type ErrorHorario,
  type ErrorMedico,
  type ErrorQuitarFecha,
  type HorarioDeMedico,
  type MedicoValido,
} from "./reglas";

export type Medico = MedicoValido & { id: string };

/** US-009: registra un médico si sus datos son válidos. */
export async function registrarMedico(
  bd: SupabaseClient,
  datos: DatosMedico,
): Promise<Resultado<Medico, ErrorMedico>> {
  const validado = validarMedico(datos);
  if (!validado.ok) return fallo(validado.error);

  const { data, error } = await bd
    .from("medicos")
    .insert(validado.valor)
    .select("id, nombre, especialidad")
    .single();
  // Un error aquí no es de los datos del usuario (la base no responde, por
  // ejemplo): se propaga y la pantalla muestra el error general.
  if (error) throw error;
  return exito(data as Medico);
}

// ── Horarios de atención ────────────────────────────────────────────────────

export type Horario = HorarioDeMedico & { id: string };

export type ResultadoRegistrarHorario =
  | { ok: true; valor: Horario }
  | { ok: false; error: ErrorHorario }
  | { ok: false; error: "HORARIO_CRUZADO"; cruce: HorarioDeMedico };

/** La base devuelve "08:00:00"; el resto del programa usa "08:00". */
const hhmm = (hora: string) => hora.slice(0, 5);

/**
 * US-010: registra un horario semanal de un médico. Valida en este orden:
 * RN-002 y RN-003 (validarHorario) y RN-004 (validarSinCruces, contra los
 * horarios que el médico ya tiene ese día de la semana). Si algo falla, no
 * guarda nada.
 *
 * Límite conocido: la base de datos no impide los cruces (RN-004 se revisa
 * solo aquí). Dos registros simultáneos del mismo médico y día podrían
 * cruzarse. Ninguna tarea del backlog lo cubre todavía.
 */
export async function registrarHorario(
  bd: SupabaseClient,
  medicoId: string,
  datos: DatosHorario,
): Promise<ResultadoRegistrarHorario> {
  const valido = validarHorario(datos);
  if (!valido.ok) return fallo(valido.error);

  const { data: existentes, error: errorLectura } = await bd
    .from("horarios_atencion")
    .select("medico_id, dia_semana, hora_inicio, hora_fin")
    .eq("medico_id", medicoId)
    .eq("dia_semana", datos.dia_semana);
  if (errorLectura) throw errorLectura;

  const nuevo: HorarioDeMedico = {
    medico_id: medicoId,
    dia_semana: datos.dia_semana,
    hora_inicio: datos.hora_inicio,
    hora_fin: datos.hora_fin,
  };
  const sinCruces = validarSinCruces(
    nuevo,
    existentes.map((h) => ({ ...h, hora_inicio: hhmm(h.hora_inicio), hora_fin: hhmm(h.hora_fin) })),
  );
  if (!sinCruces.ok) return sinCruces;

  const { data, error } = await bd
    .from("horarios_atencion")
    .insert(nuevo)
    .select("id, medico_id, dia_semana, hora_inicio, hora_fin")
    .single();
  // Un médico inexistente o una base caída no son errores del usuario.
  if (error) throw error;
  return exito({ ...data, hora_inicio: hhmm(data.hora_inicio), hora_fin: hhmm(data.hora_fin) });
}

/**
 * T-013 · Espacios de un médico en una fecha (RN-001, RN-005): los de sus
 * horarios de ese día de la semana, o ninguno si la fecha está quitada.
 * No descuenta las citas reservadas: eso es de la parte `citas` (T-020).
 */
export async function espaciosDeMedico(
  bd: SupabaseClient,
  medicoId: string,
  fecha: string,
): Promise<string[]> {
  const dia = diaSemana(fecha); // valida la fecha antes de ir a la base

  const [horarios, quitada] = await Promise.all([
    bd
      .from("horarios_atencion")
      .select("dia_semana, hora_inicio, hora_fin")
      .eq("medico_id", medicoId)
      .eq("dia_semana", dia),
    bd
      .from("fechas_quitadas")
      .select("id", { count: "exact", head: true })
      .eq("medico_id", medicoId)
      .eq("fecha", fecha),
  ]);
  if (horarios.error) throw horarios.error;
  if (quitada.error) throw quitada.error;

  return calcularEspacios(horarios.data, fecha, (quitada.count ?? 0) > 0);
}

// ── Quitar el horario de una fecha ──────────────────────────────────────────

/**
 * RN-005 · Revisa si se puede quitar el horario de un médico en una fecha
 * (validarQuitarFecha, T-014), con sus horarios y fechas quitadas. Devuelve
 * el médico. La usan P-13, P-14 y quitarFecha.
 */
export async function revisarQuitarFecha(
  bd: SupabaseClient,
  medicoId: string,
  fecha: string,
  ahora: Date,
): Promise<Resultado<Medico, ErrorQuitarFecha>> {
  const [medico, horarios, quitadas] = await Promise.all([
    bd.from("medicos").select("id, nombre, especialidad").eq("id", medicoId).single(),
    bd.from("horarios_atencion").select("dia_semana, hora_inicio, hora_fin").eq("medico_id", medicoId),
    bd.from("fechas_quitadas").select("fecha").eq("medico_id", medicoId).eq("fecha", fecha),
  ]);
  for (const r of [medico, horarios, quitadas]) if (r.error) throw r.error;

  const valida = validarQuitarFecha(
    fecha,
    ahora,
    horarios.data!,
    quitadas.data!.map((q) => q.fecha as string),
  );
  if (!valida.ok) return fallo(valida.error);
  return exito(medico.data as Medico);
}

export type CitaAfectada = { hora: string; nombre: string };
export type PreviaQuitarFecha = { medico: Medico; porCancelar: CitaAfectada[]; yaEmpezaron: CitaAfectada[] };

/**
 * T-051 · P-14 · Qué pasaría al quitar la fecha (RN-006): las citas
 * reservadas que se cancelarán y, si es hoy, las que ya empezaron y no se
 * cancelan. Solo lee.
 */
export async function previaQuitarFecha(
  bd: SupabaseClient,
  medicoId: string,
  fecha: string,
  ahora: Date,
): Promise<Resultado<PreviaQuitarFecha, ErrorQuitarFecha>> {
  const revisada = await revisarQuitarFecha(bd, medicoId, fecha, ahora);
  if (!revisada.ok) return revisada;

  const { data, error } = await bd
    .from("citas")
    .select("hora_inicio, nombre")
    .eq("medico_id", medicoId)
    .eq("fecha", fecha)
    .eq("estado", "reservada")
    .order("hora_inicio");
  if (error) throw error;

  const ahoraMs = ahora.getTime();
  const citas = data.map((c) => ({ hora: hhmm(c.hora_inicio), nombre: c.nombre as string }));
  const empezo = (c: CitaAfectada) => inicioDeEspacio(fecha, c.hora).getTime() <= ahoraMs;
  return exito({
    medico: revisada.valor,
    porCancelar: citas.filter((c) => !empezo(c)),
    yaEmpezaron: citas.filter(empezo),
  });
}

export type FichaDeMedico = {
  medico: Medico;
  horarios: DatosHorario[]; // HH:MM
  fechasQuitadas: string[]; // de hoy en adelante, en orden
};

/** T-050 · P-13: el médico, sus horarios semanales y sus fechas quitadas desde hoy. null si no existe. */
export async function fichaDeMedico(bd: SupabaseClient, medicoId: string, hoy: string): Promise<FichaDeMedico | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(medicoId)) return null;
  const [medico, horarios, quitadas] = await Promise.all([
    bd.from("medicos").select("id, nombre, especialidad").eq("id", medicoId).maybeSingle(),
    bd.from("horarios_atencion").select("dia_semana, hora_inicio, hora_fin").eq("medico_id", medicoId),
    bd.from("fechas_quitadas").select("fecha").eq("medico_id", medicoId).gte("fecha", hoy).order("fecha"),
  ]);
  for (const r of [medico, horarios, quitadas]) if (r.error) throw r.error;
  if (!medico.data) return null;
  return {
    medico: medico.data as Medico,
    horarios: horarios.data!.map((h) => ({ ...h, hora_inicio: hhmm(h.hora_inicio), hora_fin: hhmm(h.hora_fin) })),
    fechasQuitadas: quitadas.data!.map((q) => q.fecha as string),
  };
}

export type ResumenQuitarFecha = { canceladas: number; correosNoEnviados: number };

type CitaCancelada = {
  id: string;
  hora_inicio: string;
  nombre: string;
  correo: string;
  fecha: string;
};

/**
 * US-011 · Quita el horario de un médico en una fecha (RN-005) y cancela las
 * citas que todavía no empezaron (RN-006, en la función SQL quitar_fecha,
 * T-015). Después envía el correo de cancelación de cada cita, en orden de
 * hora; si uno falla, marca esa cita con correo_no_enviado (RN-022). Un
 * correo que falla no deshace la cancelación.
 */
async function quitarFechaSinRegistro(
  bd: SupabaseClient,
  enviador: Enviador,
  medicoId: string,
  fecha: string,
  ahora: Date,
): Promise<Resultado<ResumenQuitarFecha, ErrorQuitarFecha>> {
  const revisada = await revisarQuitarFecha(bd, medicoId, fecha, ahora);
  if (!revisada.ok) return revisada;

  const { data, error } = await bd.rpc("quitar_fecha", {
    p_medico_id: medicoId,
    p_fecha: fecha,
    p_ahora: ahora.toISOString(),
  });
  // Otra persona quitó la misma fecha entre la validación y este momento.
  if (error?.code === "23505") return fallo("FECHA_YA_QUITADA");
  if (error) throw error;

  const canceladas = [...(data as CitaCancelada[])].sort((a, b) =>
    a.hora_inicio.localeCompare(b.hora_inicio),
  );

  const sinCorreo: string[] = [];
  for (const cita of canceladas) {
    try {
      await enviador.enviar(correoCancelacion({ ...cita, medico: revisada.valor.nombre }));
    } catch {
      // Sin datos del paciente en registros (07); la agenda lo muestra.
      sinCorreo.push(cita.id);
    }
  }

  if (sinCorreo.length > 0) {
    const marca = await bd.from("citas").update({ correo_no_enviado: true }).in("id", sinCorreo);
    if (marca.error) throw marca.error;
  }

  return exito({ canceladas: canceladas.length, correosNoEnviados: sinCorreo.length });
}

// ── Médicos para el paciente ────────────────────────────────────────────────

/**
 * T-038 · P-01: los médicos con al menos un horario de atención (US-009),
 * ordenados por nombre. Los que no tienen horario no se ofrecen al paciente.
 */
export async function medicosConHorario(bd: SupabaseClient): Promise<Medico[]> {
  const { data, error } = await bd
    .from("medicos")
    .select("id, nombre, especialidad, horarios_atencion!inner(id)")
    .order("nombre");
  if (error) throw error;
  return data.map(({ id, nombre, especialidad }) => ({ id, nombre, especialidad }));
}

// T-053: si fallan de forma inesperada, el error se registra sin datos del paciente.
export const quitarFecha: typeof quitarFechaSinRegistro = (...a) => sinDatosPersonales("quitarFecha", () => quitarFechaSinRegistro(...a));

/** T-049 · P-12: todos los médicos, por nombre, con sus horarios semanales (HH:MM). */
export type MedicoConHorarios = Medico & { horarios: { dia_semana: number; hora_inicio: string; hora_fin: string }[] };

export async function medicosConSusHorarios(bd: SupabaseClient): Promise<MedicoConHorarios[]> {
  const { data, error } = await bd
    .from("medicos")
    .select("id, nombre, especialidad, horarios_atencion(dia_semana, hora_inicio, hora_fin)")
    .order("nombre");
  if (error) throw error;
  return data.map(({ horarios_atencion, ...m }) => ({
    ...m,
    horarios: (horarios_atencion as { dia_semana: number; hora_inicio: string; hora_fin: string }[]).map((h) => ({
      dia_semana: h.dia_semana,
      hora_inicio: hhmm(h.hora_inicio),
      hora_fin: hhmm(h.hora_fin),
    })),
  }));
}

/** El nombre de un médico (para los mensajes de P-13 y P-14). */
export async function nombreDeMedico(bd: SupabaseClient, medicoId: string): Promise<string> {
  const { data, error } = await bd.from("medicos").select("nombre").eq("id", medicoId).single();
  if (error) throw error;
  return data.nombre as string;
}
