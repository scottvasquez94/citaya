// T-045 · agendaDelDia(fecha) (US-006, P-09). Corre contra Supabase local.
// Datos ficticios. La base puede tener otros médicos (los de la demo): las
// pruebas solo miran las columnas de sus propios médicos.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { agendaDelDia, type Agenda } from "./servicios";

const bd = clienteBdPruebas();
const LUNES = "2027-03-01";
const SIGUIENTE_LUNES = "2027-03-08";
let drA: string;
let draB: string;
let n = 0;

async function cita(medico_id: string, fecha: string, hora_inicio: string, extra: Record<string, unknown> = {}) {
  n++;
  const { error } = await bd.from("citas").insert({
    medico_id,
    fecha,
    hora_inicio,
    codigo_cancelacion: `AGNDAG${"ABCDEFGHJKMNPQRSTUVWXYZ"[n]}Z`,
    nombre: `Paciente ${n}`,
    tipo_documento: "DNI",
    numero_documento: `0000${String(n).padStart(4, "0")}`,
    telefono: `9000000${String(n).padStart(2, "0")}`,
    correo: `paciente${n}@ejemplo.com`,
    ...extra,
  });
  if (error) throw error;
}

beforeAll(async () => {
  const m = await bd
    .from("medicos")
    .insert([
      { nombre: "Dr. A (prueba T-045)", especialidad: "Medicina general" },
      { nombre: "Dra. B (prueba T-045)", especialidad: null },
    ])
    .select("id, nombre");
  if (m.error) throw m.error;
  drA = m.data.find((x) => x.nombre.startsWith("Dr. A"))!.id;
  draB = m.data.find((x) => x.nombre.startsWith("Dra. B"))!.id;
  const h = await bd.from("horarios_atencion").insert([
    { medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "11:00" },
    { medico_id: draB, dia_semana: 1, hora_inicio: "09:00", hora_fin: "12:00" },
  ]);
  if (h.error) throw h.error;

  // US-006: Dr. A 3 reservadas; Dra. B 2 reservadas y 1 cancelada por "paciente".
  await cita(drA, LUNES, "08:00");
  await cita(drA, LUNES, "08:30", { correo_no_enviado: true });
  await cita(drA, LUNES, "10:00", { estado: "cancelada", cancelada_por: "paciente" });
  await cita(drA, LUNES, "10:00"); // el espacio se volvió a reservar
  await cita(draB, LUNES, "09:00");
  await cita(draB, LUNES, "09:30");
  await cita(draB, LUNES, "11:00", { estado: "cancelada", cancelada_por: "paciente", correo_no_enviado: true });

  // Lunes siguiente: horario del Dr. A quitado, con su cita cancelada por el sistema.
  const q = await bd.from("fechas_quitadas").insert({ medico_id: drA, fecha: SIGUIENTE_LUNES });
  if (q.error) throw q.error;
  await cita(drA, SIGUIENTE_LUNES, "09:00", { estado: "cancelada", cancelada_por: "sistema" });
});

afterAll(async () => {
  await bd.from("citas").delete().in("medico_id", [drA, draB]);
  await bd.from("fechas_quitadas").delete().in("medico_id", [drA, draB]);
  await bd.from("horarios_atencion").delete().in("medico_id", [drA, draB]);
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

/** La celda de un médico a una hora. */
function celda(agenda: Agenda, medicoId: string, hora: string) {
  const col = agenda.medicos.findIndex((m) => m.id === medicoId);
  const fila = agenda.filas.find((f) => f.hora === hora);
  if (col < 0 || !fila) throw new Error(`no hay celda ${medicoId} ${hora}`);
  return fila.celdas[col];
}

describe("agendaDelDia (T-045)", () => {
  it("US-006 · los dos médicos juntos, uno por columna", async () => {
    const agenda = await agendaDelDia(bd, LUNES);
    const ids = agenda.medicos.map((m) => m.id);
    expect(ids).toContain(drA);
    expect(ids).toContain(draB);
  });

  it("una fila por espacio de 30 minutos, en orden", async () => {
    const agenda = await agendaDelDia(bd, LUNES);
    const horas = agenda.filas.map((f) => f.hora);
    expect(horas).toEqual([...new Set(horas)].sort());
    for (const h of ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]) expect(horas).toContain(h);
    // La Dra. B termina a las 12:00: si hay fila de las 12:00 (por otro médico), para ella es "sin horario".
    if (horas.includes("12:00")) expect(celda(agenda, draB, "12:00").estado).toBe("sin_horario");
  });

  it("reservada: con nombre, documento, teléfono y correo", async () => {
    const c = celda(await agendaDelDia(bd, LUNES), drA, "08:00");
    expect(c.estado).toBe("reservada");
    expect(c.reservada).toMatchObject({
      nombre: expect.stringMatching(/^Paciente \d+$/),
      tipo_documento: "DNI",
      numero_documento: expect.stringMatching(/^0000/),
      telefono: expect.stringMatching(/^9000000/),
      correo: expect.stringMatching(/@ejemplo\.com$/),
      correo_no_enviado: false,
    });
    expect(c.canceladas).toEqual([]);
  });

  it("RN-022 · la cita con correo no enviado lo indica", async () => {
    expect(celda(await agendaDelDia(bd, LUNES), drA, "08:30").reservada?.correo_no_enviado).toBe(true);
  });

  it("libre: dentro del horario y sin cita reservada", async () => {
    const agenda = await agendaDelDia(bd, LUNES);
    expect(celda(agenda, drA, "09:00")).toEqual({ estado: "libre", canceladas: [] });
    expect(celda(agenda, drA, "10:30")).toEqual({ estado: "libre", canceladas: [] });
  });

  it("sin horario: fuera del horario de ese médico", async () => {
    const agenda = await agendaDelDia(bd, LUNES);
    expect(celda(agenda, draB, "08:00")).toEqual({ estado: "sin_horario", canceladas: [] });
    expect(celda(agenda, drA, "11:00")).toEqual({ estado: "sin_horario", canceladas: [] });
  });

  it("US-006 · las 10:00 se cancelaron y se volvieron a reservar: primero la reservada, después la cancelada", async () => {
    const c = celda(await agendaDelDia(bd, LUNES), drA, "10:00");
    expect(c.estado).toBe("reservada");
    expect(c.reservada?.estado).toBe("reservada");
    expect(c.canceladas).toHaveLength(1);
    expect(c.canceladas[0]).toMatchObject({ estado: "cancelada", cancelada_por: "paciente" });
  });

  it("RN-017 · una cancelada sin nueva reserva: el espacio está libre y la cancelada dice quién canceló", async () => {
    const c = celda(await agendaDelDia(bd, LUNES), draB, "11:00");
    expect(c.estado).toBe("libre");
    expect(c.canceladas).toMatchObject([{ cancelada_por: "paciente", correo_no_enviado: true }]);
  });

  it("resumen: Dr. A 3 reservadas y 1 cancelada; Dra. B 2 reservadas y 1 cancelada; correos no enviados", async () => {
    const agenda = await agendaDelDia(bd, LUNES);
    const resumen = (id: string) => agenda.medicos.find((m) => m.id === id)!.resumen;
    expect(resumen(drA)).toEqual({ reservadas: 3, canceladas: 1, correosNoEnviados: 1 });
    expect(resumen(draB)).toEqual({ reservadas: 2, canceladas: 1, correosNoEnviados: 1 });
  });

  it("horario quitado: la columna lo indica y la cita cancelada por el sistema se sigue viendo", async () => {
    const agenda = await agendaDelDia(bd, SIGUIENTE_LUNES);
    expect(agenda.medicos.find((m) => m.id === drA)?.horarioQuitado).toBe(true);
    expect(agenda.medicos.find((m) => m.id === draB)?.horarioQuitado).toBe(false);
    expect(celda(agenda, drA, "08:00")).toEqual({ estado: "horario_quitado", canceladas: [] });
    expect(celda(agenda, drA, "09:00")).toMatchObject({
      estado: "horario_quitado",
      canceladas: [{ cancelada_por: "sistema" }],
    });
    expect(celda(agenda, draB, "09:00").estado).toBe("libre");
  });

  it("un día sin horarios de estos médicos (domingo) no tiene sus columnas", async () => {
    const ids = (await agendaDelDia(bd, "2027-03-07")).medicos.map((m) => m.id);
    expect(ids).not.toContain(drA);
    expect(ids).not.toContain(draB);
  });
});
