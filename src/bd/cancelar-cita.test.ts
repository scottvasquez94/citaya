// T-030 · Función SQL cancelar_cita(id, cancelada_por) (RN-017, RN-018).
// Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteAnonimoPruebas, clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
let drA: string;

type Respuesta = { error?: string; cita?: { id: string; estado: string; cancelada_por: string } };

async function crearCita(hora = "09:00", codigo = "CNLA2345") {
  const { data, error } = await bd
    .from("citas")
    .insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: hora,
      codigo_cancelacion: codigo,
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: "00000001",
      telefono: "900000000",
      correo: "ana@ejemplo.com",
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function cancelar(id: string, por: string) {
  const { data, error } = await bd.rpc("cancelar_cita", { p_cita_id: id, p_cancelada_por: por });
  if (error) throw error;
  return data as Respuesta;
}

beforeAll(async () => {
  const { data, error } = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-030)" }).select("id").single();
  if (error) throw error;
  drA = data.id;
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
});

afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

describe("cancelar_cita (T-030)", () => {
  it("RN-018 · después de cancelar la cita de las 9:00, la fila sigue con estado cancelada y el espacio se puede reservar otra vez", async () => {
    const id = await crearCita();
    expect(await cancelar(id, "paciente")).toMatchObject({ cita: { id, estado: "cancelada", cancelada_por: "paciente" } });

    const { data } = await bd.from("citas").select("estado, cancelada_por").eq("id", id).single();
    expect(data).toEqual({ estado: "cancelada", cancelada_por: "paciente" });

    const { data: nueva, error } = await bd.rpc("reservar_cita", {
      p_medico_id: drA,
      p_fecha: "2026-12-14",
      p_hora_inicio: "09:00",
      p_codigo: "CNLB2345",
      p_nombre: "Luis Ramos",
      p_tipo_documento: "DNI",
      p_numero_documento: "00000002",
      p_telefono: "900000000",
      p_correo: "luis@ejemplo.com",
    });
    expect(error).toBeNull();
    expect((nueva as Respuesta).cita).toBeDefined();
  });

  it("RN-018 · cancelar una cita ya cancelada devuelve CITA_YA_CANCELADA y no cambia quién la canceló", async () => {
    const id = await crearCita();
    await cancelar(id, "paciente");
    expect(await cancelar(id, "recepcionista")).toEqual({ error: "CITA_YA_CANCELADA" });
    const { data } = await bd.from("citas").select("cancelada_por").eq("id", id).single();
    expect(data).toEqual({ cancelada_por: "paciente" });
  });

  it("RN-017 · registra recepcionista o sistema; un valor distinto falla (23514)", async () => {
    expect(await cancelar(await crearCita("09:00", "CNLC2345"), "recepcionista")).toMatchObject({ cita: { cancelada_por: "recepcionista" } });
    expect(await cancelar(await crearCita("09:30", "CNLD2345"), "sistema")).toMatchObject({ cita: { cancelada_por: "sistema" } });
    const { error } = await bd.rpc("cancelar_cita", { p_cita_id: await crearCita("10:00", "CNLE2345"), p_cancelada_por: "admin" });
    expect(error?.code).toBe("23514");
  });

  it("un id que no existe devuelve CITA_NO_ENCONTRADA", async () => {
    expect(await cancelar("00000000-0000-0000-0000-000000000000", "paciente")).toEqual({ error: "CITA_NO_ENCONTRADA" });
  });

  it("RN-018 · dos cancelaciones simultáneas: una cancela y la otra recibe CITA_YA_CANCELADA", async () => {
    const id = await crearCita();
    const respuestas = await Promise.all([cancelar(id, "paciente"), cancelar(id, "recepcionista")]);
    expect(respuestas.filter((r) => r.cita)).toHaveLength(1);
    expect(respuestas.filter((r) => r.error === "CITA_YA_CANCELADA")).toHaveLength(1);
  });

  it("D-011 · con la llave pública no se puede llamar a cancelar_cita", async () => {
    const id = await crearCita();
    const { error } = await clienteAnonimoPruebas().rpc("cancelar_cita", { p_cita_id: id, p_cancelada_por: "paciente" });
    expect(error?.code).toBe("42501");
  });
});
