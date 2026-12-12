// T-023 · Función SQL reservar_cita (RN-007, RN-008, D-004, D-005).
// Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteAnonimoPruebas, clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
let drA: string;
let n = 0;

type Respuesta = { error?: string; cita?: { id: string; estado: string; hora_inicio: string } };

/** Llama a reservar_cita con datos ficticios; cada llamada con otro código y DNI. */
async function reservar(fecha: string, hora: string, extra: Record<string, unknown> = {}) {
  n += 1;
  const { data, error } = await bd.rpc("reservar_cita", {
    p_medico_id: drA,
    p_fecha: fecha,
    p_hora_inicio: hora,
    p_codigo: `RSV${"ABCDEFGHJK"[n % 10]}${"MNPQRSTUVW"[Math.floor(n / 10) % 10]}234`,
    p_nombre: "Ana Pérez",
    p_tipo_documento: "DNI",
    p_numero_documento: `000000${String(n).padStart(2, "0")}`,
    p_telefono: "900000000",
    p_correo: "ana@ejemplo.com",
    ...extra,
  });
  if (error) throw error;
  return data as Respuesta;
}

beforeAll(async () => {
  const { data, error } = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-023)" }).select("id").single();
  if (error) throw error;
  drA = data.id;
  // Lunes de 8:00 a 12:00.
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
});

afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

describe("reservar_cita (T-023)", () => {
  it("RN-007 · el espacio libre del Dr. A, lunes 14/12 a las 9:00, se reserva", async () => {
    const r = await reservar("2026-12-14", "09:00");
    expect(r.error).toBeUndefined();
    expect(r.cita).toMatchObject({ estado: "reservada", hora_inicio: "09:00:00" });
    const { data } = await bd.from("citas").select("id").eq("id", r.cita!.id);
    expect(data).toHaveLength(1);
  });

  it("RN-007 · reservar al Dr. A a las 13:00 si su horario termina a las 12:00 devuelve ESPACIO_NO_DISPONIBLE", async () => {
    expect(await reservar("2026-12-14", "13:00")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
  });

  it("RN-007 · el último espacio (11:30) se reserva; el de las 12:00, no", async () => {
    expect((await reservar("2026-12-14", "11:30")).cita).toBeDefined();
    expect(await reservar("2026-12-14", "12:00")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
  });

  it("RN-007 · 23:30 no se cuela por la vuelta de la medianoche (23:30 + 30 min = 0:00)", async () => {
    expect(await reservar("2026-12-14", "23:30")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
  });

  it("RN-001 · una hora fuera de los espacios de 30 minutos (9:15) devuelve ESPACIO_NO_DISPONIBLE", async () => {
    expect(await reservar("2026-12-14", "09:15")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
  });

  it("RN-007 · otro día de la semana (martes 15/12) o un domingo devuelve ESPACIO_NO_DISPONIBLE", async () => {
    expect(await reservar("2026-12-15", "09:00")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
    expect(await reservar("2026-12-13", "09:00")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
  });

  it("RN-007 · el lunes 21/12 quitado devuelve ESPACIO_NO_DISPONIBLE", async () => {
    await bd.from("fechas_quitadas").insert({ medico_id: drA, fecha: "2026-12-21" });
    expect(await reservar("2026-12-21", "09:00")).toEqual({ error: "ESPACIO_NO_DISPONIBLE" });
  });

  it("RN-008 · reservar el espacio ya reservado devuelve ESPACIO_TOMADO", async () => {
    await reservar("2026-12-14", "09:00");
    expect(await reservar("2026-12-14", "09:00")).toEqual({ error: "ESPACIO_TOMADO" });
    const { data } = await bd.from("citas").select("id").eq("medico_id", drA);
    expect(data).toHaveLength(1);
  });

  it("RN-018 · un espacio cuya cita se canceló se puede reservar otra vez", async () => {
    const r = await reservar("2026-12-14", "09:00");
    await bd.from("citas").update({ estado: "cancelada", cancelada_por: "paciente" }).eq("id", r.cita!.id);
    expect((await reservar("2026-12-14", "09:00")).cita).toBeDefined();
  });

  it("D-009 · un código que ya existe devuelve CODIGO_REPETIDO (el servicio genera otro)", async () => {
    await reservar("2026-12-14", "09:00", { p_codigo: "K7MQ2XPA" });
    expect(await reservar("2026-12-14", "10:00", { p_codigo: "K7MQ2XPA" })).toEqual({ error: "CODIGO_REPETIDO" });
  });

  it("D-011 · con la llave pública no se puede llamar a reservar_cita", async () => {
    const { error } = await clienteAnonimoPruebas().rpc("reservar_cita", {
      p_medico_id: drA,
      p_fecha: "2026-12-14",
      p_hora_inicio: "09:00",
      p_codigo: "ANNM2345",
      p_nombre: "Ana Pérez",
      p_tipo_documento: "DNI",
      p_numero_documento: "00000001",
      p_telefono: "900000000",
      p_correo: "ana@ejemplo.com",
    });
    expect(error?.code).toBe("42501");
  });
});
