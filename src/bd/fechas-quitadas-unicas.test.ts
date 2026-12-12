// T-057 · Una fecha se quita una sola vez por médico (RN-005; 07, modelo de
// datos). Es la última barrera si falla `validarQuitarFecha` (T-014).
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

async function quitarFecha(medicoId: string, fecha: string) {
  const { error } = await bd.from("fechas_quitadas").insert({ medico_id: medicoId, fecha });
  return error;
}

beforeAll(async () => {
  drA = await crearMedico("Dr. A (prueba T-057)");
  draB = await crearMedico("Dra. B (prueba T-057)");
});

afterEach(async () => {
  await bd.from("fechas_quitadas").delete().in("medico_id", [drA, draB]);
});

afterAll(async () => {
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

describe("fechas quitadas únicas (T-057)", () => {
  it("RN-005 · quitar dos veces el 21/12 del Dr. A da el error 23505", async () => {
    expect(await quitarFecha(drA, "2026-12-21")).toBeNull();
    expect((await quitarFecha(drA, "2026-12-21"))?.code).toBe(UNIQUE_VIOLATION);
  });

  it("RN-005 · quitar el 21/12 del Dr. A y de la Dra. B sí se guarda", async () => {
    expect(await quitarFecha(drA, "2026-12-21")).toBeNull();
    expect(await quitarFecha(draB, "2026-12-21")).toBeNull();
  });

  it("RN-005 · quitar el 21/12 y el 28/12 del Dr. A sí se guarda", async () => {
    expect(await quitarFecha(drA, "2026-12-21")).toBeNull();
    expect(await quitarFecha(drA, "2026-12-28")).toBeNull();
  });
});
