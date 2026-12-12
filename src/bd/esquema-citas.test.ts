// T-002 · Esquema de la tabla `citas` (07, modelo de datos).
// Datos ficticios (principio 5).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
let medicoId: string;

const CHECK_VIOLATION = "23514";

function citaFicticia(extra: Record<string, unknown>) {
  return {
    medico_id: medicoId,
    fecha: "2026-12-14",
    hora_inicio: "09:00",
    codigo_cancelacion: "K7MQ2XPA",
    nombre: "Ana Pérez",
    tipo_documento: "DNI",
    numero_documento: "00000001",
    telefono: "900000000",
    correo: "ana@ejemplo.com",
    ...extra,
  };
}

beforeAll(async () => {
  const { data, error } = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba T-002)" })
    .select("id")
    .single();
  if (error) throw error;
  medicoId = data.id;
});

afterAll(async () => {
  if (!medicoId) return;
  await bd.from("citas").delete().eq("medico_id", medicoId);
  await bd.from("medicos").delete().eq("id", medicoId);
});

async function insertarCita(extra: Record<string, unknown>) {
  const { data, error } = await bd
    .from("citas")
    .insert(citaFicticia(extra))
    .select("id")
    .single();
  if (data) await bd.from("citas").delete().eq("id", data.id);
  return error;
}

describe("tabla citas (T-002)", () => {
  it("RN-017 · una cita cancelada sin cancelada_por da error de la base de datos", async () => {
    const error = await insertarCita({ estado: "cancelada" });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-017 · una cita cancelada con cancelada_por = 'admin' da error de la base de datos", async () => {
    const error = await insertarCita({ estado: "cancelada", cancelada_por: "admin" });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it.each(["paciente", "recepcionista", "sistema"])(
    "RN-017 · una cita cancelada con cancelada_por = '%s' se guarda",
    async (quien) => {
      const error = await insertarCita({ estado: "cancelada", cancelada_por: quien });
      expect(error).toBeNull();
    },
  );

  it("RN-017 · una cita reservada no puede tener cancelada_por", async () => {
    const error = await insertarCita({ estado: "reservada", cancelada_por: "paciente" });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it("RN-017 · una cita nueva queda reservada, sin cancelada_por y con correo_no_enviado = false", async () => {
    const { data, error } = await bd
      .from("citas")
      .insert(citaFicticia({}))
      .select("estado, cancelada_por, correo_no_enviado, creada_en")
      .single();
    expect(error).toBeNull();
    expect(data).toMatchObject({
      estado: "reservada",
      cancelada_por: null,
      correo_no_enviado: false,
    });
    expect(data?.creada_en).toBeTruthy();
    await bd.from("citas").delete().eq("medico_id", medicoId);
  });

  it("estado solo acepta 'reservada' o 'cancelada'", async () => {
    const error = await insertarCita({ estado: "atendida" });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it("tipo_documento solo acepta 'DNI' o 'CE' (Q-026)", async () => {
    expect(await insertarCita({ tipo_documento: "PASAPORTE" })).toMatchObject({
      code: CHECK_VIOLATION,
    });
    expect(
      await insertarCita({ tipo_documento: "CE", numero_documento: "000000001" }),
    ).toBeNull();
  });
});
