// T-056 · `check` en horarios_atencion (RN-002, RN-003; 07, modelo de datos).
// Es la última barrera si falla `validarHorario` (T-009, T-010).
// dia_semana: 1 = lunes … 6 = sábado (7 = domingo). Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
const CHECK_VIOLATION = "23514";
let drA: string;

async function insertarHorario(dia: number, inicio: string, fin: string) {
  const { error } = await bd
    .from("horarios_atencion")
    .insert({ medico_id: drA, dia_semana: dia, hora_inicio: inicio, hora_fin: fin });
  return error;
}

beforeAll(async () => {
  const { data, error } = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba T-056)" })
    .select("id")
    .single();
  if (error) throw error;
  drA = data.id;
});

afterEach(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
});

afterAll(async () => {
  await bd.from("medicos").delete().eq("id", drA);
});

describe("check de horarios_atencion (T-056)", () => {
  it("RN-002 · domingo de 9:00 a 13:00 da el error 23514", async () => {
    expect((await insertarHorario(7, "09:00", "13:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-002 · un día fuera de 1 a 7 da el error 23514", async () => {
    expect((await insertarHorario(0, "09:00", "13:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-002 · viernes de 17:00 a 19:00 da el error 23514", async () => {
    expect((await insertarHorario(5, "17:00", "19:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-002 · lunes de 7:30 a 10:00 da el error 23514", async () => {
    expect((await insertarHorario(1, "07:30", "10:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-003 · martes de 8:15 a 12:00 da el error 23514", async () => {
    expect((await insertarHorario(2, "08:15", "12:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-003 · martes de 8:00 a 11:45 da el error 23514", async () => {
    expect((await insertarHorario(2, "08:00", "11:45"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-003 · martes de 8:00:30 a 12:00 (con segundos) da el error 23514", async () => {
    expect((await insertarHorario(2, "08:00:30", "12:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-003 · de 12:00 a 10:00 da el error 23514", async () => {
    expect((await insertarHorario(2, "12:00", "10:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-003 · de 10:00 a 10:00 (sin duración) da el error 23514", async () => {
    expect((await insertarHorario(2, "10:00", "10:00"))?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-002 · sábado de 9:00 a 13:00 se guarda", async () => {
    expect(await insertarHorario(6, "09:00", "13:00")).toBeNull();
  });

  it("RN-002 · lunes de 8:00 a 18:00 (el horario completo) se guarda", async () => {
    expect(await insertarHorario(1, "08:00", "18:00")).toBeNull();
  });

  it("RN-003 · miércoles de 8:30 a 12:30 se guarda", async () => {
    expect(await insertarHorario(3, "08:30", "12:30")).toBeNull();
  });
});
