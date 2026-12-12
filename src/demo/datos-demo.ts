// T-007 · Datos ficticios para la demo (principio 5, D-002).
// Nombres inventados, correos @ejemplo.com, documentos que empiezan con 0000
// y teléfonos 9000000NN. Las fechas se calculan desde `hoy` (hora de Lima),
// para que la agenda del día (US-006) siempre muestre citas.
import type { SupabaseClient } from "@supabase/supabase-js";

type ClaveMedico = "A" | "B";

export type MedicoDemo = { clave: ClaveMedico; nombre: string; especialidad: string };
export type HorarioDemo = {
  medico: ClaveMedico;
  dia_semana: number; // 1 = lunes … 6 = sábado
  hora_inicio: string;
  hora_fin: string;
};
export type FechaQuitadaDemo = { medico: ClaveMedico; fecha: string };
export type CitaDemo = {
  medico: ClaveMedico;
  fecha: string;
  hora_inicio: string;
  estado: "reservada" | "cancelada";
  cancelada_por: "paciente" | "recepcionista" | "sistema" | null;
  codigo_cancelacion: string;
  nombre: string;
  tipo_documento: "DNI" | "CE";
  numero_documento: string;
  telefono: string;
  correo: string;
  correo_no_enviado: boolean;
};
export type DatosDemo = {
  medicos: MedicoDemo[];
  horarios: HorarioDemo[];
  fechasQuitadas: FechaQuitadaDemo[];
  citas: CitaDemo[];
};

const MEDICOS: MedicoDemo[] = [
  { clave: "A", nombre: "Dr. A", especialidad: "Medicina general" },
  { clave: "B", nombre: "Dra. B", especialidad: "Pediatría" },
];

const HORARIOS: HorarioDemo[] = [
  // Dr. A: lunes a viernes de 8:00 a 13:00; sábado de 8:00 a 12:00.
  ...[1, 2, 3, 4, 5].map((dia) => ({ medico: "A" as const, dia_semana: dia, hora_inicio: "08:00", hora_fin: "13:00" })),
  { medico: "A", dia_semana: 6, hora_inicio: "08:00", hora_fin: "12:00" },
  // Dra. B: lunes a sábado de 9:00 a 13:00; lunes a viernes de 15:00 a 18:00.
  ...[1, 2, 3, 4, 5, 6].map((dia) => ({ medico: "B" as const, dia_semana: dia, hora_inicio: "09:00", hora_fin: "13:00" })),
  ...[1, 2, 3, 4, 5].map((dia) => ({ medico: "B" as const, dia_semana: dia, hora_inicio: "15:00", hora_fin: "18:00" })),
];

type Paciente = Pick<CitaDemo, "nombre" | "tipo_documento" | "numero_documento" | "telefono" | "correo">;

function paciente(nombre: string, correo: string, documento: string, n: number, tipo: "DNI" | "CE" = "DNI"): Paciente {
  return {
    nombre,
    tipo_documento: tipo,
    numero_documento: documento,
    telefono: `9000000${String(n).padStart(2, "0")}`,
    correo: `${correo}@ejemplo.com`,
  };
}

const ANA = paciente("Ana Pérez", "ana.perez", "00000001", 1);
const LUIS = paciente("Luis Ramos", "luis.ramos", "00000002", 2);
const ROSA = paciente("Rosa Díaz", "rosa.diaz", "00000003", 3);
const JORGE = paciente("Jorge Salas", "jorge.salas", "00000004", 4);
const MARIA = paciente("María Quispe", "maria.quispe", "00000005", 5);
const CARLOS = paciente("Carlos Vega", "carlos.vega", "000000101", 6, "CE");
const PEDRO = paciente("Pedro Ríos", "pedro.rios", "00000006", 7);
const LUCIA = paciente("Lucía Torres", "lucia.torres", "00000007", 8);

function diaSemana(fecha: string): number {
  const d = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** El mismo día si es de lunes a sábado; si es domingo, el lunes siguiente. */
function diaDeAtencion(fecha: string): string {
  return diaSemana(fecha) === 7 ? sumarDias(fecha, 1) : fecha;
}

function reservada(medico: ClaveMedico, fecha: string, hora: string, codigo: string, p: Paciente): CitaDemo {
  return {
    medico,
    fecha,
    hora_inicio: hora,
    estado: "reservada",
    cancelada_por: null,
    codigo_cancelacion: codigo,
    correo_no_enviado: false,
    ...p,
  };
}

function cancelada(
  medico: ClaveMedico,
  fecha: string,
  hora: string,
  codigo: string,
  p: Paciente,
  por: "paciente" | "recepcionista" | "sistema",
): CitaDemo {
  return { ...reservada(medico, fecha, hora, codigo, p), estado: "cancelada", cancelada_por: por };
}

/**
 * Datos de la demo a partir de `hoy` (AAAA-MM-DD, hora de Lima).
 * Solo usa espacios que existen todos los días de atención: Dr. A de 8:00 a
 * 11:30 y Dra. B de 9:00 a 12:30.
 */
export function datosDemo(hoy: string): DatosDemo {
  const dia1 = diaDeAtencion(hoy);
  const dia2 = diaDeAtencion(sumarDias(dia1, 1));
  const quitada = sumarDias(dia1, 7); // mismo día de la semana: el Dr. A atiende

  const citas: CitaDemo[] = [
    // Agenda del día (US-006): los dos médicos, con canceladas.
    reservada("A", dia1, "08:00", "DEMA2345", ANA),
    reservada("A", dia1, "08:30", "DEMB2345", LUIS),
    cancelada("A", dia1, "09:00", "DEMC2345", ROSA, "paciente"),
    reservada("A", dia1, "09:00", "DEMD2345", JORGE), // espacio vuelto a reservar
    { ...reservada("A", dia1, "10:00", "DEME2345", MARIA), correo_no_enviado: true }, // US-012
    reservada("B", dia1, "09:00", "DEMF2345", CARLOS),
    reservada("B", dia1, "09:30", "DEMG2345", ANA), // segunda cita de Ana ese día (RN-011)
    cancelada("B", dia1, "10:30", "DEMH2345", PEDRO, "recepcionista"),
    // Día siguiente de atención.
    reservada("A", dia2, "09:00", "DEMJ2345", LUCIA),
    reservada("B", dia2, "11:00", "DEMK2345", LUIS),
    // Fecha quitada del Dr. A: su cita quedó cancelada por el sistema (RN-006).
    cancelada("A", quitada, "08:30", "DEMM2345", ROSA, "sistema"),
  ];

  return {
    medicos: MEDICOS,
    horarios: HORARIOS,
    fechasQuitadas: [{ medico: "A", fecha: quitada }],
    citas,
  };
}

/**
 * Carga los datos de la demo. Se niega si ya hay médicos: nunca borra ni
 * mezcla datos existentes. Para empezar de nuevo en local: `npx supabase db reset`.
 */
export async function cargarDatosDemo(bd: SupabaseClient, hoy: string): Promise<DatosDemo> {
  const { count, error: errorConteo } = await bd
    .from("medicos")
    .select("id", { count: "exact", head: true });
  if (errorConteo) throw errorConteo;
  if ((count ?? 0) > 0) {
    throw new Error(
      "La base de datos ya tiene médicos. El script de la demo solo carga en una base vacía (en local: `npx supabase db reset`).",
    );
  }

  const datos = datosDemo(hoy);

  const { data: medicos, error: errorMedicos } = await bd
    .from("medicos")
    .insert(datos.medicos.map(({ nombre, especialidad }) => ({ nombre, especialidad })))
    .select("id, nombre");
  if (errorMedicos) throw errorMedicos;
  const idDe = (clave: ClaveMedico) => {
    const nombre = MEDICOS.find((m) => m.clave === clave)!.nombre;
    return medicos.find((m) => m.nombre === nombre)!.id as string;
  };

  const pasos = [
    bd.from("horarios_atencion").insert(
      datos.horarios.map(({ medico, ...h }) => ({ medico_id: idDe(medico), ...h })),
    ),
    bd.from("fechas_quitadas").insert(
      datos.fechasQuitadas.map(({ medico, fecha }) => ({ medico_id: idDe(medico), fecha })),
    ),
  ];
  for (const { error } of await Promise.all(pasos)) if (error) throw error;

  // Primero las canceladas: así el índice de citas cruzadas (T-003) acepta la
  // reserva que reutiliza un espacio cancelado.
  const ordenadas = [...datos.citas].sort((a, b) =>
    a.estado === b.estado ? 0 : a.estado === "cancelada" ? -1 : 1,
  );
  const { error: errorCitas } = await bd
    .from("citas")
    .insert(ordenadas.map(({ medico, ...c }) => ({ medico_id: idDe(medico), ...c })));
  if (errorCitas) throw errorCitas;

  return datos;
}
