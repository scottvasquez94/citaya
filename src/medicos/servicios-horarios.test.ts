// T-012 · Servicio registrarHorario (US-010): valida con T-009 a T-011 y
// guarda. T-013 · Servicio espaciosDeMedico (RN-001, RN-005).
// Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { espaciosDeMedico, registrarHorario } from "./servicios";

const bd = clienteBdPruebas();
let drA: string;
let draB: string;

async function crearMedico(nombre: string) {
  const { data, error } = await bd.from("medicos").insert({ nombre }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

async function horariosDe(medicoId: string) {
  const { data, error } = await bd
    .from("horarios_atencion")
    .select("dia_semana, hora_inicio, hora_fin")
    .eq("medico_id", medicoId)
    .order("dia_semana")
    .order("hora_inicio");
  if (error) throw error;
  return data;
}

beforeAll(async () => {
  drA = await crearMedico("Dr. A (prueba T-012)");
  draB = await crearMedico("Dra. B (prueba T-012)");
});

afterEach(async () => {
  await bd.from("horarios_atencion").delete().in("medico_id", [drA, draB]);
  await bd.from("fechas_quitadas").delete().in("medico_id", [drA, draB]);
});

afterAll(async () => {
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

const LUNES = 1;

describe("registrarHorario (T-012)", () => {
  it("US-010 · con \"Dr. A, lunes de 8:00 a 12:00\", registrar \"Dr. A, lunes de 14:00 a 18:00\" guarda los dos", async () => {
    expect((await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "12:00" })).ok).toBe(true);

    const resultado = await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "14:00", hora_fin: "18:00" });
    expect(resultado).toMatchObject({
      ok: true,
      valor: { medico_id: drA, dia_semana: LUNES, hora_inicio: "14:00", hora_fin: "18:00" },
    });
    expect(await horariosDe(drA)).toEqual([
      { dia_semana: LUNES, hora_inicio: "08:00:00", hora_fin: "12:00:00" },
      { dia_semana: LUNES, hora_inicio: "14:00:00", hora_fin: "18:00:00" },
    ]);
  });

  it("RN-004 · \"Dr. A, lunes de 11:00 a 13:00\" devuelve HORARIO_CRUZADO con el horario que choca, y no se guarda", async () => {
    await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "12:00" });

    const resultado = await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "11:00", hora_fin: "13:00" });
    expect(resultado).toEqual({
      ok: false,
      error: "HORARIO_CRUZADO",
      cruce: { medico_id: drA, dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "12:00" },
    });
    expect(await horariosDe(drA)).toHaveLength(1);
  });

  it("RN-004 · \"Dra. B, lunes de 11:00 a 13:00\" se guarda aunque el Dr. A atienda a esa hora", async () => {
    await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "12:00" });
    expect((await registrarHorario(bd, draB, { dia_semana: LUNES, hora_inicio: "11:00", hora_fin: "13:00" })).ok).toBe(true);
  });

  it("RN-002 · \"domingo de 9:00 a 13:00\" devuelve HORARIO_FUERA_DEL_CONSULTORIO y no se guarda", async () => {
    expect(await registrarHorario(bd, drA, { dia_semana: 7, hora_inicio: "09:00", hora_fin: "13:00" })).toEqual({
      ok: false,
      error: "HORARIO_FUERA_DEL_CONSULTORIO",
    });
    expect(await horariosDe(drA)).toHaveLength(0);
  });

  it("RN-003 · \"martes de 8:15 a 12:00\" devuelve HORARIO_NO_MEDIA_HORA y no se guarda", async () => {
    expect(await registrarHorario(bd, drA, { dia_semana: 2, hora_inicio: "08:15", hora_fin: "12:00" })).toEqual({
      ok: false,
      error: "HORARIO_NO_MEDIA_HORA",
    });
    expect(await horariosDe(drA)).toHaveLength(0);
  });

  it("RN-003 · \"de 12:00 a 10:00\" devuelve HORARIO_INICIO_MAYOR y no se guarda", async () => {
    expect(await registrarHorario(bd, drA, { dia_semana: 2, hora_inicio: "12:00", hora_fin: "10:00" })).toEqual({
      ok: false,
      error: "HORARIO_INICIO_MAYOR",
    });
    expect(await horariosDe(drA)).toHaveLength(0);
  });
});

describe("espaciosDeMedico (T-013)", () => {
  it("US-010 · después de registrar \"Dr. A, lunes de 14:00 a 18:00\", sus espacios del lunes 14/12 incluyen 14:00 y 17:30 (prueba de T-012)", async () => {
    await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "14:00", hora_fin: "18:00" });
    const espacios = await espaciosDeMedico(bd, drA, "2026-12-14");
    expect(espacios).toContain("14:00");
    expect(espacios).toContain("17:30");
    expect(espacios).not.toContain("18:00");
    expect(espacios).toHaveLength(8);
  });

  it("RN-001 · \"Dr. A, lunes de 8:00 a 10:00\" da 8:00, 8:30, 9:00 y 9:30 el lunes 14/12", async () => {
    await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "10:00" });
    expect(await espaciosDeMedico(bd, drA, "2026-12-14")).toEqual(["08:00", "08:30", "09:00", "09:30"]);
  });

  it("RN-005 · con el 21/12 quitado, ese día da una lista vacía y el 14/12 no cambia", async () => {
    await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "10:00" });
    const { error } = await bd.from("fechas_quitadas").insert({ medico_id: drA, fecha: "2026-12-21" });
    expect(error).toBeNull();
    expect(await espaciosDeMedico(bd, drA, "2026-12-21")).toEqual([]);
    expect(await espaciosDeMedico(bd, drA, "2026-12-14")).toHaveLength(4);
  });

  it("RN-005 · una fecha quitada de otro médico no afecta al Dr. A", async () => {
    await registrarHorario(bd, drA, { dia_semana: LUNES, hora_inicio: "08:00", hora_fin: "10:00" });
    await bd.from("fechas_quitadas").insert({ medico_id: draB, fecha: "2026-12-21" });
    expect(await espaciosDeMedico(bd, drA, "2026-12-21")).toHaveLength(4);
  });
});
