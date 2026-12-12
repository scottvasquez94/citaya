// T-004 · El código de cancelación es único (RN-013, D-009).
// Datos ficticios (principio 5).
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
const UNIQUE_VIOLATION = "23505";
let drA: string;

function cita(codigo: string, hora: string, numeroDocumento: string) {
  return {
    medico_id: drA,
    fecha: "2026-12-14",
    hora_inicio: hora,
    codigo_cancelacion: codigo,
    nombre: "Ana Pérez",
    tipo_documento: "DNI",
    numero_documento: numeroDocumento,
    telefono: "900000000",
    correo: "ana@ejemplo.com",
  };
}

async function insertar(fila: Record<string, unknown>) {
  const { error } = await bd.from("citas").insert(fila);
  return error;
}

beforeAll(async () => {
  const { data, error } = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba T-004)" })
    .select("id")
    .single();
  if (error) throw error;
  drA = data.id;
});

afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
});

afterAll(async () => {
  await bd.from("medicos").delete().eq("id", drA);
});

describe("código de cancelación único (T-004)", () => {
  it("RN-013 · dos citas con el código K7MQ2XPA dan el error 23505", async () => {
    expect(await insertar(cita("K7MQ2XPA", "09:00", "00000001"))).toBeNull();
    const error = await insertar(cita("K7MQ2XPA", "09:30", "00000002"));
    expect(error?.code).toBe(UNIQUE_VIOLATION);
  });

  it("RN-013 · el código sigue siendo único aunque la primera cita esté cancelada", async () => {
    expect(
      await insertar({
        ...cita("K7MQ2XPA", "09:00", "00000001"),
        estado: "cancelada",
        cancelada_por: "paciente",
      }),
    ).toBeNull();
    const error = await insertar(cita("K7MQ2XPA", "09:30", "00000002"));
    expect(error?.code).toBe(UNIQUE_VIOLATION);
  });

  it("RN-013 · dos citas con códigos distintos sí se guardan", async () => {
    expect(await insertar(cita("K7MQ2XPA", "09:00", "00000001"))).toBeNull();
    expect(await insertar(cita("H4RT9WXN", "09:30", "00000002"))).toBeNull();
  });
});
