// T-003 · Índice único parcial contra citas cruzadas (D-004, principio 2).
// Datos ficticios (principio 5).
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
const UNIQUE_VIOLATION = "23505";
let drA: string;
let draB: string;

async function crearMedico(nombre: string) {
  const { data, error } = await bd.from("medicos").insert({ nombre }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

function cita(medicoId: string, codigo: string, extra: Record<string, unknown> = {}) {
  return {
    medico_id: medicoId,
    fecha: "2026-12-14",
    hora_inicio: "09:00",
    codigo_cancelacion: codigo,
    nombre: "Ana Pérez",
    tipo_documento: "DNI",
    numero_documento: "00000001",
    telefono: "900000000",
    correo: "ana@ejemplo.com",
    ...extra,
  };
}

async function insertar(fila: Record<string, unknown>) {
  const { error } = await bd.from("citas").insert(fila);
  return error;
}

beforeAll(async () => {
  drA = await crearMedico("Dr. A (prueba T-003)");
  draB = await crearMedico("Dra. B (prueba T-003)");
});

afterEach(async () => {
  await bd.from("citas").delete().in("medico_id", [drA, draB]);
});

afterAll(async () => {
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

describe("citas cruzadas (T-003)", () => {
  it("RN-008 · dos citas reservadas del Dr. A el lunes 14/12 a las 9:00 dan el error 23505", async () => {
    expect(await insertar(cita(drA, "AAAA2222"))).toBeNull();
    const error = await insertar(cita(drA, "BBBB3333", { nombre: "Luis Ramos", numero_documento: "00000002" }));
    expect(error?.code).toBe(UNIQUE_VIOLATION);
  });

  it("RN-008 · una cita cancelada y una reservada en el mismo espacio sí se guardan (RN-018)", async () => {
    expect(
      await insertar(cita(drA, "AAAA2222", { estado: "cancelada", cancelada_por: "paciente" })),
    ).toBeNull();
    expect(await insertar(cita(drA, "BBBB3333"))).toBeNull();
  });

  it("RN-008 · cancelar la cita reservada libera el espacio para otra reserva", async () => {
    const { data } = await bd.from("citas").insert(cita(drA, "AAAA2222")).select("id").single();
    const { error: errorCancelar } = await bd
      .from("citas")
      .update({ estado: "cancelada", cancelada_por: "recepcionista" })
      .eq("id", data!.id);
    expect(errorCancelar).toBeNull();
    expect(await insertar(cita(drA, "BBBB3333"))).toBeNull();
  });

  it("RN-008 · el mismo espacio de dos médicos distintos sí se guarda", async () => {
    expect(await insertar(cita(drA, "AAAA2222"))).toBeNull();
    expect(await insertar(cita(draB, "BBBB3333"))).toBeNull();
  });

  it("RN-008 · el Dr. A a las 9:00 y a las 9:30 del mismo día sí se guarda", async () => {
    expect(await insertar(cita(drA, "AAAA2222"))).toBeNull();
    expect(await insertar(cita(drA, "BBBB3333", { hora_inicio: "09:30" }))).toBeNull();
  });
});
