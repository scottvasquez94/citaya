// Servicios de la parte `citas`. Corre contra Supabase local. Datos ficticios.
// T-017 · espaciosLibres (RN-009). T-018 · anticipación en la web (RN-010).
// T-019 · canal recepcion (RN-021). T-020 · sin reservados ni fechas quitadas (RN-007).
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { espaciosLibres } from "./servicios";

const bd = clienteBdPruebas();
const HOY_A_LAS_10 = inicioDeEspacio("2026-12-11", "10:00"); // viernes 11/12
let drA: string;

beforeAll(async () => {
  const { data, error } = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba citas)" })
    .select("id")
    .single();
  if (error) throw error;
  drA = data.id;
  // Viernes de 8:00 a 10:00 (el 8/01/2027 y el 15/01/2027 son viernes) y
  // lunes de 9:00 a 12:00.
  const horario = await bd.from("horarios_atencion").insert([
    { medico_id: drA, dia_semana: 5, hora_inicio: "08:00", hora_fin: "10:00" },
    { medico_id: drA, dia_semana: 1, hora_inicio: "09:00", hora_fin: "12:00" },
  ]);
  if (horario.error) throw horario.error;
});

afterAll(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

describe("espaciosLibres · plazo de 30 días (T-017)", () => {
  it("RN-009 · hoy 11/12, el 15/01 da una lista vacía", async () => {
    expect(await espaciosLibres(bd, drA, "2027-01-15", HOY_A_LAS_10)).toEqual([]);
  });

  it("RN-009 · hoy 11/12, el 8/01 no da una lista vacía", async () => {
    expect(await espaciosLibres(bd, drA, "2027-01-08", HOY_A_LAS_10)).toEqual([
      "08:00",
      "08:30",
      "09:00",
      "09:30",
    ]);
  });

  it("RN-009 · una fecha pasada da una lista vacía", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-04", HOY_A_LAS_10)).toEqual([]);
  });
});

describe("espaciosLibres · anticipación en la web (T-018)", () => {
  const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);

  it("RN-010 · a las 9:50 del lunes 14/12, el espacio de las 10:00 no aparece (ni el de las 10:30)", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("09:50"))).toEqual(["11:00", "11:30"]);
  });

  it("RN-010 · a las 8:50 sí aparece", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("08:50"))).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
    ]);
  });

  it("RN-010 · \"web\" es el canal por defecto", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("09:50"), "web")).toEqual(["11:00", "11:30"]);
  });

  it("RN-010 · a las 11:00 ya no queda ningún espacio libre por la web ese día", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("11:00"))).toEqual([]);
  });
});

describe("espaciosLibres · canal recepcion (T-019)", () => {
  const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);

  it("RN-021 · a las 10:40, con canal recepcion, aparece el espacio de las 11:00", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("10:40"), "recepcion")).toEqual(["11:00", "11:30"]);
  });

  it("RN-021 · a las 11:10, con canal recepcion, el de las 11:00 ya no aparece", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("11:10"), "recepcion")).toEqual(["11:30"]);
  });

  it("RN-010 · a las 10:40 por la web, el de las 11:00 no aparece (falta menos de 1 hora)", async () => {
    expect(await espaciosLibres(bd, drA, "2026-12-14", lunes("10:40"), "web")).toEqual([]);
  });

  it("RN-009 · el plazo de 30 días también vale para la recepcionista", async () => {
    expect(await espaciosLibres(bd, drA, "2027-01-15", HOY_A_LAS_10, "recepcion")).toEqual([]);
  });
});

describe("espaciosLibres · sin espacios reservados ni fechas quitadas (T-020)", () => {
  // Hoy = viernes 11/12 a las 10:00; el lunes 14/12 el Dr. A atiende de 9:00 a 12:00.
  let codigo = 0;
  async function reservar(hora: string, extra: Record<string, unknown> = {}) {
    codigo += 1;
    const { error } = await bd.from("citas").insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: hora,
      codigo_cancelacion: `LBR${"ABCDEFGH"[codigo % 8]}2345`,
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: `0000000${codigo % 10}`,
      telefono: "900000000",
      correo: "ana@ejemplo.com",
      ...extra,
    });
    if (error) throw error;
  }

  afterEach(async () => {
    await bd.from("citas").delete().eq("medico_id", drA);
    await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
  });

  it("RN-007 · con la cita de las 9:00 reservada, el lunes 14/12 da 9:30, 10:00… sin 9:00 (US-001)", async () => {
    await reservar("09:00");
    expect(await espaciosLibres(bd, drA, "2026-12-14", HOY_A_LAS_10)).toEqual([
      "09:30", "10:00", "10:30", "11:00", "11:30",
    ]);
  });

  it("RN-018 · una cita cancelada no ocupa su espacio", async () => {
    await reservar("09:00", { estado: "cancelada", cancelada_por: "paciente" });
    expect(await espaciosLibres(bd, drA, "2026-12-14", HOY_A_LAS_10)).toContain("09:00");
  });

  it("RN-007 · los reservados tampoco aparecen para la recepcionista", async () => {
    await reservar("11:00");
    expect(await espaciosLibres(bd, drA, "2026-12-14", inicioDeEspacio("2026-12-14", "10:40"), "recepcion")).toEqual([
      "11:30",
    ]);
  });

  it("RN-007 · con el 21/12 quitado, da una lista vacía", async () => {
    const { error } = await bd.from("fechas_quitadas").insert({ medico_id: drA, fecha: "2026-12-21" });
    expect(error).toBeNull();
    expect(await espaciosLibres(bd, drA, "2026-12-21", HOY_A_LAS_10)).toEqual([]);
  });

  it("RN-020 · el resultado son solo horas: sin datos de quién reservó", async () => {
    await reservar("09:00");
    const libres = await espaciosLibres(bd, drA, "2026-12-14", HOY_A_LAS_10);
    expect(libres.every((h) => /^\d{2}:\d{2}$/.test(h))).toBe(true);
  });
});
