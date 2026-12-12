// Servicios de la parte `citas` (07): aplican las reglas y usan la base de
// datos. Usan los servicios de `medicos` para saber qué espacios existen; no
// escriben en sus tablas.
import type { SupabaseClient } from "@supabase/supabase-js";
import { sinDatosPersonales } from "../compartido/registro";
import type { Enviador } from "../correos/enviador";
import { correoCancelacion, correoConfirmacion } from "../correos/plantillas";
import { exito, fallo, type Resultado } from "../compartido/resultado";
import { espaciosDeMedico, type Medico } from "../medicos/servicios";
import { calcularEspacios, diaSemana } from "../medicos/reglas";
import { ahoraLima } from "../compartido/hora-lima";
import { generarCodigo, normalizarCodigo } from "./codigo";
import {
  dentroDelPlazo,
  noEmpezo,
  puedeCancelarPaciente,
  reservableAhora,
  ultimoDiaDelPlazo,
  validarDatosPaciente,
  type Canal,
  type DatosPaciente,
  type ErrorDeCampo,
} from "./reglas";

/**
 * Espacios libres ("HH:MM") de un médico en una fecha.
 * T-017 · RN-009: nada fuera de los próximos 30 días.
 * T-018 · RN-010: por la web, solo los que empiezan dentro de 1 hora o más.
 * T-019 · RN-021: para la recepcionista, los que todavía no empezaron.
 * T-020 · RN-007: sin los espacios con una cita reservada (las canceladas no
 * ocupan, RN-018) ni los de una fecha quitada (espaciosDeMedico, T-013).
 * Devuelve solo horas: nunca datos de quién reservó (RN-020).
 */
export async function espaciosLibres(
  bd: SupabaseClient,
  medicoId: string,
  fecha: string,
  ahora: Date,
  canal: Canal = "web",
): Promise<string[]> {
  if (!dentroDelPlazo(fecha, ahora)) return [];
  const [espacios, reservadas] = await Promise.all([
    espaciosDeMedico(bd, medicoId, fecha),
    bd
      .from("citas")
      .select("hora_inicio")
      .eq("medico_id", medicoId)
      .eq("fecha", fecha)
      .eq("estado", "reservada"),
  ]);
  if (reservadas.error) throw reservadas.error;
  const ocupados = new Set(reservadas.data.map((c) => (c.hora_inicio as string).slice(0, 5)));

  return espacios.filter(
    (hora) => !ocupados.has(hora) && reservableAhora(fecha, hora, ahora, canal),
  );
}

export type EstadoEspacios = "fuera_de_plazo" | "no_atiende" | "sin_libres" | "con_libres";

export type DatosEspacios = {
  medico: Medico;
  fecha: string;
  hoy: string;
  ultimoDia: string;
  estado: EstadoEspacios;
  espacios: string[]; // HH:MM, solo si estado = con_libres
};

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * T-039 · P-02 (web): el médico, la fecha y sus espacios libres, con el
 * estado vacío que corresponde (09). Devuelve null si el médico no existe.
 * - fuera_de_plazo: la fecha no está en los próximos 30 días (RN-009);
 * - no_atiende: ese día no tiene horario o se quitó (RN-001, RN-005);
 * - sin_libres: tiene espacios, pero ninguno libre con 1 hora (RN-007, RN-010).
 */
export async function consultarEspacios(
  bd: SupabaseClient,
  medicoId: string,
  fecha: string,
  ahora: Date,
): Promise<DatosEspacios | null> {
  if (!FORMATO_UUID.test(medicoId)) return null;
  const { data: medico, error } = await bd
    .from("medicos")
    .select("id, nombre, especialidad")
    .eq("id", medicoId)
    .maybeSingle();
  if (error) throw error;
  if (!medico) return null;

  const base = { medico, fecha, hoy: ahoraLima(ahora).fecha, ultimoDia: ultimoDiaDelPlazo(ahora) };
  if (!dentroDelPlazo(fecha, ahora)) return { ...base, estado: "fuera_de_plazo", espacios: [] };
  if ((await espaciosDeMedico(bd, medicoId, fecha)).length === 0) {
    return { ...base, estado: "no_atiende", espacios: [] };
  }
  const libres = await espaciosLibres(bd, medicoId, fecha, ahora, "web");
  return { ...base, estado: libres.length > 0 ? "con_libres" : "sin_libres", espacios: libres };
}

// ── Reservar ────────────────────────────────────────────────────────────────

export type SolicitudReserva = {
  medicoId: string;
  fecha: string; // AAAA-MM-DD
  hora: string; // HH:MM
  paciente: DatosPaciente;
};

export type CitaReservada = {
  id: string;
  medico_id: string;
  fecha: string;
  hora_inicio: string; // HH:MM
  codigo_cancelacion: string;
  nombre: string;
  correo: string;
  correo_no_enviado: boolean;
};

export type ErrorReserva =
  | "ESPACIO_NO_DISPONIBLE"
  | "ANTICIPACION_INSUFICIENTE"
  | "ESPACIO_INICIADO"
  | "ESPACIO_TOMADO"
  | "LIMITE_DIARIO";

export type ResultadoReserva =
  | { ok: true; valor: CitaReservada }
  | { ok: false; error: ErrorReserva }
  | { ok: false; errores: ErrorDeCampo[] };

const INTENTOS_CODIGO = 5;

/**
 * US-002 (web) y US-007 (recepción). En este orden:
 * 1. datos del paciente (RN-012, T-021): errores por campo;
 * 2. plazo de 30 días (RN-009): ESPACIO_NO_DISPONIBLE;
 * 3. anticipación: por la web, 1 hora (RN-010, ANTICIPACION_INSUFICIENTE);
 *    en recepción, que no haya empezado (RN-021, ESPACIO_INICIADO);
 * 4. genera el código (D-009) y llama a reservar_cita (T-023, T-024), que
 *    revisa el espacio (RN-007), los cruces (RN-008) y el límite (RN-011).
 *    Si el código ya existe, genera otro.
 * 5. T-028 · envía el correo de confirmación (RN-013) después de guardar. Si
 *    falla, la cita queda reservada igual y se marca correo_no_enviado
 *    (RN-022); la pantalla muestra el código de todos modos.
 * `generar` solo se cambia en las pruebas.
 */
async function reservarCitaSinRegistro(
  bd: SupabaseClient,
  enviador: Enviador,
  solicitud: SolicitudReserva,
  canal: Canal,
  ahora: Date,
  generar: () => string = generarCodigo,
): Promise<ResultadoReserva> {
  const datos = validarDatosPaciente(solicitud.paciente);
  if (!datos.ok) return { ok: false, errores: datos.errores };

  const { fecha, hora, medicoId } = solicitud;
  if (!dentroDelPlazo(fecha, ahora)) return { ok: false, error: "ESPACIO_NO_DISPONIBLE" };
  if (!reservableAhora(fecha, hora, ahora, canal)) {
    return { ok: false, error: canal === "web" ? "ANTICIPACION_INSUFICIENTE" : "ESPACIO_INICIADO" };
  }

  for (let intento = 0; intento < INTENTOS_CODIGO; intento++) {
    const p = datos.valor;
    const { data, error } = await bd.rpc("reservar_cita", {
      p_medico_id: medicoId,
      p_fecha: fecha,
      p_hora_inicio: hora,
      p_codigo: generar(),
      p_nombre: p.nombre,
      p_tipo_documento: p.tipo_documento,
      p_numero_documento: p.numero_documento,
      p_telefono: p.telefono,
      p_correo: p.correo,
    });
    if (error) throw error;

    const respuesta = data as { error?: string; cita?: CitaReservada };
    if (respuesta.error === "CODIGO_REPETIDO") continue;
    if (respuesta.error) return { ok: false, error: respuesta.error as ErrorReserva };

    const c = respuesta.cita!;
    const cita: CitaReservada = {
      id: c.id,
      medico_id: c.medico_id,
      fecha: c.fecha,
      hora_inicio: c.hora_inicio.slice(0, 5),
      codigo_cancelacion: c.codigo_cancelacion,
      nombre: c.nombre,
      correo: c.correo,
      correo_no_enviado: c.correo_no_enviado,
    };
    cita.correo_no_enviado = !(await enviarConfirmacion(bd, enviador, cita));
    return { ok: true, valor: cita };
  }
  throw new Error(`No se pudo generar un código de cancelación libre en ${INTENTOS_CODIGO} intentos.`);
}

/** Envía la confirmación; si falla, marca la cita. Devuelve si se envió. */
async function enviarConfirmacion(bd: SupabaseClient, enviador: Enviador, cita: CitaReservada): Promise<boolean> {
  try {
    const medico = await bd.from("medicos").select("nombre").eq("id", cita.medico_id).single();
    if (medico.error) throw medico.error;
    await enviador.enviar(correoConfirmacion({ ...cita, medico: medico.data.nombre }));
    return true;
  } catch {
    // Sin datos del paciente en los registros (07). La agenda lo muestra.
    const marca = await bd.from("citas").update({ correo_no_enviado: true }).eq("id", cita.id);
    if (marca.error) throw marca.error;
    return false;
  }
}

// ── Buscar y cancelar ───────────────────────────────────────────────────────

/** Lo que ve el paciente con su código: sin documento, teléfono ni correo. */
export type CitaPorCodigo = {
  medico: string;
  fecha: string;
  hora_inicio: string; // HH:MM
  nombre: string;
  estado: "reservada" | "cancelada";
};

/**
 * T-029 · RN-015: busca la cita de un código. Solo devuelve médico, fecha,
 * hora, nombre y estado. Un código mal escrito o inexistente devuelve
 * CODIGO_NO_VALIDO (sin decir cuál de los dos).
 */
export async function buscarPorCodigo(
  bd: SupabaseClient,
  texto: string,
): Promise<Resultado<CitaPorCodigo, "CODIGO_NO_VALIDO">> {
  const codigo = normalizarCodigo(texto);
  if (!codigo) return fallo("CODIGO_NO_VALIDO");

  const { data, error } = await bd
    .from("citas")
    .select("fecha, hora_inicio, nombre, estado, medicos(nombre)")
    .eq("codigo_cancelacion", codigo)
    .maybeSingle();
  if (error) throw error;
  if (!data) return fallo("CODIGO_NO_VALIDO");

  const medico = data.medicos as unknown as { nombre: string };
  return exito({
    medico: medico.nombre,
    fecha: data.fecha,
    hora_inicio: (data.hora_inicio as string).slice(0, 5),
    nombre: data.nombre,
    estado: data.estado,
  });
}

type FilaCita = {
  id: string;
  medico_id: string;
  fecha: string;
  hora_inicio: string;
  nombre: string;
  correo: string;
  estado: "reservada" | "cancelada";
  medicos: { nombre: string };
};

const COLUMNAS_CITA = "id, medico_id, fecha, hora_inicio, nombre, correo, estado, medicos(nombre)";

/** Una cita recién cancelada, con si se pudo enviar el correo (P-07, RN-022). */
export type CitaCancelada = CitaPorCodigo & { correo_enviado: boolean };

/**
 * Llama a cancelar_cita (T-030) y, si se canceló, envía el correo de
 * cancelación (T-033 · RN-018). Si el correo falla, la cita queda cancelada
 * igual y se marca correo_no_enviado (RN-022).
 */
async function cancelar(
  bd: SupabaseClient,
  enviador: Enviador,
  cita: FilaCita,
  canceladaPor: "paciente" | "recepcionista",
): Promise<Resultado<CitaCancelada, "CITA_YA_CANCELADA">> {
  const { data, error } = await bd.rpc("cancelar_cita", { p_cita_id: cita.id, p_cancelada_por: canceladaPor });
  if (error) throw error;
  const respuesta = data as { error?: string };
  if (respuesta.error === "CITA_YA_CANCELADA") return fallo("CITA_YA_CANCELADA");
  if (respuesta.error) throw new Error(`cancelar_cita: ${respuesta.error}`);

  const hora = cita.hora_inicio.slice(0, 5);
  let correo_enviado = true;
  try {
    await enviador.enviar(correoCancelacion({ ...cita, hora_inicio: hora, medico: cita.medicos.nombre }));
  } catch {
    correo_enviado = false;
    // Sin datos del paciente en los registros (07). La agenda lo muestra.
    const marca = await bd.from("citas").update({ correo_no_enviado: true }).eq("id", cita.id);
    if (marca.error) throw marca.error;
  }
  return exito({
    medico: cita.medicos.nombre,
    fecha: cita.fecha,
    hora_inicio: hora,
    nombre: cita.nombre,
    estado: "cancelada",
    correo_enviado,
  });
}

/**
 * T-031 · US-004 · El paciente cancela con su código (RN-015) si faltan 2
 * horas o más (RN-014); si no, PLAZO_CANCELACION y la cita no cambia.
 * Queda cancelada_por = 'paciente'.
 */
async function cancelarComoPacienteSinRegistro(
  bd: SupabaseClient,
  enviador: Enviador,
  texto: string,
  ahora: Date,
): Promise<Resultado<CitaCancelada, "CODIGO_NO_VALIDO" | "CITA_YA_CANCELADA" | "PLAZO_CANCELACION">> {
  const codigo = normalizarCodigo(texto);
  if (!codigo) return fallo("CODIGO_NO_VALIDO");

  const { data, error } = await bd.from("citas").select(COLUMNAS_CITA).eq("codigo_cancelacion", codigo).maybeSingle();
  if (error) throw error;
  if (!data) return fallo("CODIGO_NO_VALIDO");
  const cita = data as unknown as FilaCita;

  if (cita.estado === "cancelada") return fallo("CITA_YA_CANCELADA");
  if (!puedeCancelarPaciente(cita.fecha, cita.hora_inicio, ahora)) return fallo("PLAZO_CANCELACION");
  return cancelar(bd, enviador, cita, "paciente");
}

/**
 * T-032 · US-008 · La recepcionista cancela una cita de la agenda mientras
 * no haya empezado (RN-016); si ya empezó, CITA_INICIADA y no cambia.
 * Queda cancelada_por = 'recepcionista'. El id viene de la agenda: si no
 * existe, es un error interno.
 */
async function cancelarComoRecepcionistaSinRegistro(
  bd: SupabaseClient,
  enviador: Enviador,
  citaId: string,
  ahora: Date,
): Promise<Resultado<CitaCancelada, "CITA_YA_CANCELADA" | "CITA_INICIADA">> {
  const { data, error } = await bd.from("citas").select(COLUMNAS_CITA).eq("id", citaId).single();
  if (error) throw error;
  const cita = data as unknown as FilaCita;

  if (cita.estado === "cancelada") return fallo("CITA_YA_CANCELADA");
  if (!noEmpezo(cita.fecha, cita.hora_inicio, ahora)) return fallo("CITA_INICIADA");
  return cancelar(bd, enviador, cita, "recepcionista");
}

// ── Agenda del día (recepcionista) ──────────────────────────────────────────

/** Una cita como la ve la recepcionista (RN-020: solo con sesión). */
export type CitaAgenda = {
  id: string;
  estado: "reservada" | "cancelada";
  cancelada_por: "paciente" | "recepcionista" | "sistema" | null;
  nombre: string;
  tipo_documento: "DNI" | "CE";
  numero_documento: string;
  telefono: string;
  correo: string;
  correo_no_enviado: boolean;
};

/**
 * Estado de un espacio de un médico. `reservada` es la cita vigente (si hay)
 * y `canceladas` las canceladas de ese espacio, de la más reciente a la más
 * antigua: en P-09 van debajo de la reservada (US-006).
 */
export type CeldaAgenda = {
  estado: "libre" | "reservada" | "sin_horario" | "horario_quitado";
  reservada?: CitaAgenda;
  canceladas: CitaAgenda[];
};

export type ColumnaAgenda = Medico & {
  horarioQuitado: boolean;
  resumen: { reservadas: number; canceladas: number; correosNoEnviados: number };
};

export type Agenda = {
  fecha: string;
  medicos: ColumnaAgenda[]; // columnas, por nombre
  filas: { hora: string; celdas: CeldaAgenda[] }[]; // una celda por médico, en el orden de `medicos`
};

const COLUMNAS_AGENDA =
  "id, medico_id, hora_inicio, estado, cancelada_por, nombre, tipo_documento, numero_documento, telefono, correo, correo_no_enviado, creada_en";

/**
 * T-045 · US-006 · P-09: la agenda de un día, con una columna por médico que
 * atiende ese día de la semana (o que tiene citas ese día) y una fila por
 * espacio de 30 minutos, de la primera hora de atención a la última. Si
 * nadie atiende, `medicos` queda vacío ("Ningún médico atiende el …").
 */
export async function agendaDelDia(bd: SupabaseClient, fecha: string): Promise<Agenda> {
  const dia = diaSemana(fecha); // valida la fecha
  const [medicos, horarios, quitadas, citas] = await Promise.all([
    bd.from("medicos").select("id, nombre, especialidad").order("nombre"),
    bd.from("horarios_atencion").select("medico_id, dia_semana, hora_inicio, hora_fin").eq("dia_semana", dia),
    bd.from("fechas_quitadas").select("medico_id").eq("fecha", fecha),
    bd.from("citas").select(COLUMNAS_AGENDA).eq("fecha", fecha).order("creada_en", { ascending: false }),
  ]);
  for (const r of [medicos, horarios, quitadas, citas]) if (r.error) throw r.error;

  const quitado = new Set(quitadas.data!.map((q) => q.medico_id as string));
  const citasDe = (medicoId: string) => citas.data!.filter((c) => c.medico_id === medicoId);
  const espaciosDe = new Map<string, Set<string>>();
  for (const m of medicos.data!) {
    const suyos = horarios.data!.filter((h) => h.medico_id === m.id);
    espaciosDe.set(m.id, new Set(calcularEspacios(suyos, fecha, false)));
  }

  const columnas: ColumnaAgenda[] = medicos.data!
    .filter((m) => espaciosDe.get(m.id)!.size > 0 || citasDe(m.id).length > 0)
    .map((m) => {
      const suyas = citasDe(m.id);
      return {
        ...m,
        horarioQuitado: quitado.has(m.id),
        resumen: {
          reservadas: suyas.filter((c) => c.estado === "reservada").length,
          canceladas: suyas.filter((c) => c.estado === "cancelada").length,
          correosNoEnviados: suyas.filter((c) => c.correo_no_enviado).length,
        },
      };
    });

  const horas = new Set<string>();
  for (const m of columnas) {
    for (const h of espaciosDe.get(m.id)!) horas.add(h);
    for (const c of citasDe(m.id)) horas.add((c.hora_inicio as string).slice(0, 5));
  }

  type FilaAgenda = NonNullable<typeof citas.data>[number];
  const aCita = ({ medico_id: _m, hora_inicio: _h, creada_en: _c, ...c }: FilaAgenda) => c as CitaAgenda;

  const filas = [...horas].sort().map((hora) => ({
    hora,
    celdas: columnas.map((m): CeldaAgenda => {
      const aqui = citasDe(m.id).filter((c) => (c.hora_inicio as string).slice(0, 5) === hora);
      const reservada = aqui.find((c) => c.estado === "reservada");
      const canceladas = aqui.filter((c) => c.estado === "cancelada").map(aCita);
      if (reservada) return { estado: "reservada", reservada: aCita(reservada), canceladas };
      if (!espaciosDe.get(m.id)!.has(hora)) return { estado: "sin_horario", canceladas };
      return { estado: m.horarioQuitado ? "horario_quitado" : "libre", canceladas };
    }),
  }));

  return { fecha, medicos: columnas, filas };
}

// T-053: si fallan de forma inesperada, el error se registra sin datos del paciente.
export const reservarCita: typeof reservarCitaSinRegistro = (...a) => sinDatosPersonales("reservarCita", () => reservarCitaSinRegistro(...a));
export const cancelarComoPaciente: typeof cancelarComoPacienteSinRegistro = (...a) => sinDatosPersonales("cancelarComoPaciente", () => cancelarComoPacienteSinRegistro(...a));
export const cancelarComoRecepcionista: typeof cancelarComoRecepcionistaSinRegistro = (...a) => sinDatosPersonales("cancelarComoRecepcionista", () => cancelarComoRecepcionistaSinRegistro(...a));

/** T-048 · P-11: la cita que la recepcionista va a cancelar (lo que muestra la pregunta). */
export type CitaParaCancelar = {
  id: string;
  medico: string;
  fecha: string;
  hora_inicio: string; // HH:MM
  nombre: string;
  estado: "reservada" | "cancelada";
};

export async function citaParaRecepcion(bd: SupabaseClient, id: string): Promise<CitaParaCancelar | null> {
  if (!FORMATO_UUID.test(id)) return null;
  const { data, error } = await bd
    .from("citas")
    .select("id, fecha, hora_inicio, nombre, estado, medicos(nombre)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    medico: (data.medicos as unknown as { nombre: string }).nombre,
    fecha: data.fecha,
    hora_inicio: (data.hora_inicio as string).slice(0, 5),
    nombre: data.nombre,
    estado: data.estado,
  };
}
