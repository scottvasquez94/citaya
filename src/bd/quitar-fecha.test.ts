// T-015 · Función SQL quitar_fecha(medico, fecha, ahora) (RN-006, D-005).
// En una transacción: guarda la fecha quitada y cancela, con
// cancelada_por = 'sistema', las citas reservadas que todavía no empezaron.
// Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { clienteAnonimoPruebas, clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
let drA: string;
let draB: string;
let codigo = 0;

async function crearMedico(nombre: string) {
  const { data, error } = await bd.from("medicos").insert({ nombre }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

/** Crea una cita y devuelve su id. Cada una con un código y un DNI distintos. */
async function crearCita(medicoId: string, fecha: string, hora: string, extra: Record<string, unknown> = {}) {
  codigo += 1;
  const n = String(codigo).padStart(2, "0");
  const { data, error } = await bd
    .from("citas")
    .insert({
      medico_id: medicoId,
      fecha,
      hora_inicio: hora,
      codigo_cancelacion: `QF${"ABCDEFGHJK"[codigo % 10]}${"MNPQRSTUVW"[Math.floor(codigo / 10) % 10]}2345`,
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: `000000${n}`,
      telefono: "900000000",
      correo: "ana@ejemplo.com",
      ...extra,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function estadoDe(id: string) {
  const { data, error } = await bd.from("citas").select("estado, cancelada_por").eq("id", id).single();
  if (error) throw error;
  return data;
}

function quitarFecha(medicoId: string, fecha: string, ahora: Date) {
  return bd.rpc("quitar_fecha", {
    p_medico_id: medicoId,
    p_fecha: fecha,
    p_ahora: ahora.toISOString(),
  });
}

const VIERNES_11_A_LAS_10 = inicioDeEspacio("2026-12-11", "10:00");

beforeAll(async () => {
  drA = await crearMedico("Dr. A (prueba T-015)");
  draB = await crearMedico("Dra. B (prueba T-015)");
});

afterEach(async () => {
  await bd.from("citas").delete().in("medico_id", [drA, draB]);
  await bd.from("fechas_quitadas").delete().in("medico_id", [drA, draB]);
});

afterAll(async () => {
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

describe("quitar_fecha (T-015)", () => {
  it("RN-006 · con 3 citas del Dr. A el lunes 21/12, las 3 quedan canceladas por \"sistema\"", async () => {
    const ids = [
      await crearCita(drA, "2026-12-21", "08:00"),
      await crearCita(drA, "2026-12-21", "08:30"),
      await crearCita(drA, "2026-12-21", "09:00"),
    ];

    const { data, error } = await quitarFecha(drA, "2026-12-21", VIERNES_11_A_LAS_10);
    expect(error).toBeNull();
    expect((data as { id: string }[]).map((c) => c.id).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      expect(await estadoDe(id)).toEqual({ estado: "cancelada", cancelada_por: "sistema" });
    }

    const { data: quitadas } = await bd.from("fechas_quitadas").select("fecha").eq("medico_id", drA);
    expect(quitadas).toEqual([{ fecha: "2026-12-21" }]);
  });

  it("RN-006 · a las 10:15 del lunes 14/12, la cita de las 10:00 sigue reservada y la de las 10:30 se cancela", async () => {
    const diez = await crearCita(drA, "2026-12-14", "10:00");
    const diezYMedia = await crearCita(drA, "2026-12-14", "10:30");

    const { data, error } = await quitarFecha(drA, "2026-12-14", inicioDeEspacio("2026-12-14", "10:15"));
    expect(error).toBeNull();
    expect((data as { id: string }[]).map((c) => c.id)).toEqual([diezYMedia]);
    expect(await estadoDe(diez)).toEqual({ estado: "reservada", cancelada_por: null });
    expect(await estadoDe(diezYMedia)).toEqual({ estado: "cancelada", cancelada_por: "sistema" });
  });

  it("RN-006 · a las 10:00 en punto, la cita de las 10:00 ya empezó y no se cancela", async () => {
    const diez = await crearCita(drA, "2026-12-14", "10:00");
    await quitarFecha(drA, "2026-12-14", inicioDeEspacio("2026-12-14", "10:00"));
    expect(await estadoDe(diez)).toEqual({ estado: "reservada", cancelada_por: null });
  });

  it("RN-017 · una cita ya cancelada por el paciente conserva quién la canceló", async () => {
    const id = await crearCita(drA, "2026-12-21", "08:00", { estado: "cancelada", cancelada_por: "paciente" });
    const { data } = await quitarFecha(drA, "2026-12-21", VIERNES_11_A_LAS_10);
    expect(data).toEqual([]);
    expect(await estadoDe(id)).toEqual({ estado: "cancelada", cancelada_por: "paciente" });
  });

  it("RN-005 · no toca las citas de otro médico ni las de otras fechas", async () => {
    const deB = await crearCita(draB, "2026-12-21", "09:00");
    const otroLunes = await crearCita(drA, "2026-12-28", "09:00");
    await quitarFecha(drA, "2026-12-21", VIERNES_11_A_LAS_10);
    expect(await estadoDe(deB)).toEqual({ estado: "reservada", cancelada_por: null });
    expect(await estadoDe(otroLunes)).toEqual({ estado: "reservada", cancelada_por: null });
  });

  it("D-005 · quitar dos veces la misma fecha falla (23505) y no cancela nada: es una sola transacción", async () => {
    expect((await quitarFecha(drA, "2026-12-21", VIERNES_11_A_LAS_10)).error).toBeNull();
    // Una cita que aparece después (por ejemplo, guardada a mano) no debe cancelarse
    // si la segunda llamada falla.
    const nueva = await crearCita(drA, "2026-12-21", "11:00");

    const { error } = await quitarFecha(drA, "2026-12-21", VIERNES_11_A_LAS_10);
    expect(error?.code).toBe("23505");
    expect(await estadoDe(nueva)).toEqual({ estado: "reservada", cancelada_por: null });
  });

  it("RN-018 · el espacio de una cita cancelada por quitar la fecha no se borra: la fila sigue en la base", async () => {
    const id = await crearCita(drA, "2026-12-21", "08:00");
    await quitarFecha(drA, "2026-12-21", VIERNES_11_A_LAS_10);
    const { data } = await bd.from("citas").select("id").eq("id", id);
    expect(data).toHaveLength(1);
  });

  it("D-011 · con la llave pública no se puede llamar a quitar_fecha", async () => {
    const id = await crearCita(drA, "2026-12-21", "08:00");
    const { error } = await clienteAnonimoPruebas().rpc("quitar_fecha", {
      p_medico_id: drA,
      p_fecha: "2026-12-21",
      p_ahora: VIERNES_11_A_LAS_10.toISOString(),
    });
    expect(error?.code).toBe("42501"); // permiso denegado
    expect(await estadoDe(id)).toEqual({ estado: "reservada", cancelada_por: null });
    const { data } = await bd.from("fechas_quitadas").select("id").eq("medico_id", drA);
    expect(data).toEqual([]);
  });
});
