// T-024 · reservar_cita: máximo 2 citas activas por documento y día (RN-011).
// Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
let drA: string;
let draB: string;
let n = 0;

type Respuesta = { error?: string; cita?: { id: string } };

async function reservar(medico: string, fecha: string, hora: string, tipo: "DNI" | "CE", numero: string) {
  n += 1;
  const { data, error } = await bd.rpc("reservar_cita", {
    p_medico_id: medico,
    p_fecha: fecha,
    p_hora_inicio: hora,
    p_codigo: `LMT${"ABCDEFGHJK"[n % 10]}${"MNPQRSTUVW"[Math.floor(n / 10) % 10]}234`,
    p_nombre: "Ana Pérez",
    p_tipo_documento: tipo,
    p_numero_documento: numero,
    p_telefono: "900000000",
    p_correo: "ana@ejemplo.com",
  });
  if (error) throw error;
  return data as Respuesta;
}

async function crearMedico(nombre: string) {
  const { data, error } = await bd.from("medicos").insert({ nombre }).select("id").single();
  if (error) throw error;
  const h = await bd
    .from("horarios_atencion")
    .insert({ medico_id: data.id, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
  return data.id as string;
}

beforeAll(async () => {
  drA = await crearMedico("Dr. A (prueba T-024)");
  draB = await crearMedico("Dra. B (prueba T-024)");
});

afterEach(async () => {
  await bd.from("citas").delete().in("medico_id", [drA, draB]);
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().in("medico_id", [drA, draB]);
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

describe("límite diario en reservar_cita (T-024)", () => {
  it("RN-011 · el DNI 00000001 con 2 citas activas el lunes 14/12: la tercera devuelve LIMITE_DIARIO", async () => {
    expect((await reservar(drA, "2026-12-14", "09:00", "DNI", "00000001")).cita).toBeDefined();
    expect((await reservar(draB, "2026-12-14", "11:00", "DNI", "00000001")).cita).toBeDefined();
    expect(await reservar(drA, "2026-12-14", "10:00", "DNI", "00000001")).toEqual({ error: "LIMITE_DIARIO" });
    const { data } = await bd.from("citas").select("id").eq("numero_documento", "00000001").in("medico_id", [drA, draB]);
    expect(data).toHaveLength(2);
  });

  it("RN-011 · con una de ellas cancelada, la tercera sí se acepta", async () => {
    const primera = await reservar(drA, "2026-12-14", "09:00", "DNI", "00000001");
    await reservar(draB, "2026-12-14", "11:00", "DNI", "00000001");
    await bd.from("citas").update({ estado: "cancelada", cancelada_por: "paciente" }).eq("id", primera.cita!.id);
    expect((await reservar(drA, "2026-12-14", "10:00", "DNI", "00000001")).cita).toBeDefined();
  });

  it("RN-011 · el CE 000000001 no suma con el DNI 00000001", async () => {
    await reservar(drA, "2026-12-14", "09:00", "DNI", "00000001");
    await reservar(draB, "2026-12-14", "11:00", "DNI", "00000001");
    expect((await reservar(drA, "2026-12-14", "10:00", "CE", "000000001")).cita).toBeDefined();
  });

  it("RN-011 · el mismo documento con un mismo número en el otro tipo tampoco suma (DNI 00000001 / CE 00000001X)", async () => {
    await reservar(drA, "2026-12-14", "09:00", "CE", "00000001X");
    await reservar(drA, "2026-12-14", "09:30", "CE", "00000001X");
    expect((await reservar(drA, "2026-12-14", "10:00", "DNI", "00000001")).cita).toBeDefined();
  });

  it("RN-011 · el límite es por día: otro lunes (21/12) sí se acepta", async () => {
    await reservar(drA, "2026-12-14", "09:00", "DNI", "00000001");
    await reservar(drA, "2026-12-14", "09:30", "DNI", "00000001");
    expect((await reservar(drA, "2026-12-21", "09:00", "DNI", "00000001")).cita).toBeDefined();
  });
});
