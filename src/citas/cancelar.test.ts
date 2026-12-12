// Fase 3 · Cancelaciones. Corre contra Supabase local. Datos ficticios.
// T-029 · buscarPorCodigo (RN-015). T-031 · cancelarComoPaciente (RN-014).
// T-032 · cancelarComoRecepcionista (RN-016). T-033 · correo de cancelación (RN-017, RN-018, RN-022).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { EnviadorFalso } from "../correos/enviador-falso";
import { buscarPorCodigo, cancelarComoPaciente, cancelarComoRecepcionista } from "./servicios";

const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);

const bd = clienteBdPruebas();
let drA: string;

async function crearCita(codigo: string, extra: Record<string, unknown> = {}) {
  const { data, error } = await bd
    .from("citas")
    .insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: "09:00",
      codigo_cancelacion: codigo,
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: "00000001",
      telefono: "900000000",
      correo: "ana@ejemplo.com",
      ...extra,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

beforeAll(async () => {
  const { data, error } = await bd.from("medicos").insert({ nombre: "Dr. A (prueba cancelar)" }).select("id").single();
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

describe("buscarPorCodigo (T-029)", () => {
  beforeEach(async () => {
    await crearCita("K7MQ2XPA");
  });

  it("RN-015 · \"k7mq-2xpa\" encuentra la cita K7MQ2XPA", async () => {
    expect(await buscarPorCodigo(bd, "k7mq-2xpa")).toEqual({
      ok: true,
      valor: {
        medico: "Dr. A (prueba cancelar)",
        fecha: "2026-12-14",
        hora_inicio: "09:00",
        nombre: "Ana Pérez",
        estado: "reservada",
      },
    });
  });

  it("RN-015 · acepta espacios: \" K7MQ 2XPA \"", async () => {
    expect((await buscarPorCodigo(bd, " K7MQ 2XPA ")).ok).toBe(true);
  });

  it("RN-015 · el resultado no tiene documento, teléfono ni correo", async () => {
    const r = await buscarPorCodigo(bd, "K7MQ2XPA");
    expect(r.ok).toBe(true);
    const texto = JSON.stringify(r);
    for (const dato of ["00000001", "900000000", "ana@ejemplo.com", "numero_documento", "telefono", "correo"]) {
      expect(texto).not.toContain(dato);
    }
  });

  it("RN-015 · un código inexistente devuelve CODIGO_NO_VALIDO", async () => {
    expect(await buscarPorCodigo(bd, "H4RT9WXN")).toEqual({ ok: false, error: "CODIGO_NO_VALIDO" });
  });

  it("RN-015 · un código con otro formato (vacío, corto o con símbolos) devuelve CODIGO_NO_VALIDO", async () => {
    for (const codigo of ["", "K7MQ", "K7MQ2XPA9", "K7MQ*XPA", "%"]) {
      expect(await buscarPorCodigo(bd, codigo)).toEqual({ ok: false, error: "CODIGO_NO_VALIDO" });
    }
  });

  it("RN-018 · una cita cancelada se encuentra, con su estado", async () => {
    await crearCita("H4RT9WXN", { hora_inicio: "10:00", estado: "cancelada", cancelada_por: "paciente" });
    expect(await buscarPorCodigo(bd, "H4RT9WXN")).toMatchObject({ ok: true, valor: { estado: "cancelada" } });
  });
});

async function estadoDe(id: string) {
  const { data, error } = await bd.from("citas").select("estado, cancelada_por").eq("id", id).single();
  if (error) throw error;
  return data;
}

describe("cancelarComoPaciente (T-031)", () => {
  it("RN-014 · cita a las 9:00: a las 7:00 se cancela con cancelada_por = 'paciente'", async () => {
    const id = await crearCita("K7MQ2XPA");
    const r = await cancelarComoPaciente(bd, new EnviadorFalso(), "k7mq-2xpa", lunes("07:00"));
    expect(r).toMatchObject({ ok: true, valor: { fecha: "2026-12-14", hora_inicio: "09:00", medico: "Dr. A (prueba cancelar)" } });
    expect(await estadoDe(id)).toEqual({ estado: "cancelada", cancelada_por: "paciente" });
  });

  it("RN-014 · a las 7:30 devuelve PLAZO_CANCELACION y la cita sigue reservada", async () => {
    const id = await crearCita("K7MQ2XPA");
    expect(await cancelarComoPaciente(bd, new EnviadorFalso(), "K7MQ2XPA", lunes("07:30"))).toEqual({
      ok: false,
      error: "PLAZO_CANCELACION",
    });
    expect(await estadoDe(id)).toEqual({ estado: "reservada", cancelada_por: null });
  });

  it("RN-014 · un instante después de las 7:00 ya no se puede (faltan menos de 2 horas)", async () => {
    await crearCita("K7MQ2XPA");
    const r = await cancelarComoPaciente(bd, new EnviadorFalso(), "K7MQ2XPA", new Date(lunes("07:00").getTime() + 1000));
    expect(r).toEqual({ ok: false, error: "PLAZO_CANCELACION" });
  });

  it("RN-015 · un código inexistente devuelve CODIGO_NO_VALIDO", async () => {
    expect(await cancelarComoPaciente(bd, new EnviadorFalso(), "H4RT9WXN", lunes("07:00"))).toEqual({
      ok: false,
      error: "CODIGO_NO_VALIDO",
    });
  });

  it("RN-018 · una cita ya cancelada devuelve CITA_YA_CANCELADA", async () => {
    await crearCita("K7MQ2XPA", { estado: "cancelada", cancelada_por: "recepcionista" });
    expect(await cancelarComoPaciente(bd, new EnviadorFalso(), "K7MQ2XPA", lunes("07:00"))).toEqual({
      ok: false,
      error: "CITA_YA_CANCELADA",
    });
  });

  it("RN-015 · el código solo cancela su propia cita", async () => {
    const deAna = await crearCita("K7MQ2XPA");
    const deLuis = await crearCita("H4RT9WXN", { hora_inicio: "10:00", nombre: "Luis Ramos", numero_documento: "00000002" });
    await cancelarComoPaciente(bd, new EnviadorFalso(), "K7MQ2XPA", lunes("07:00"));
    expect(await estadoDe(deAna)).toMatchObject({ estado: "cancelada" });
    expect(await estadoDe(deLuis)).toMatchObject({ estado: "reservada" });
  });
});

describe("cancelarComoRecepcionista (T-032)", () => {
  it("RN-016 · cita a las 9:00: a las 8:45 se cancela con cancelada_por = 'recepcionista'", async () => {
    const id = await crearCita("K7MQ2XPA");
    expect((await cancelarComoRecepcionista(bd, new EnviadorFalso(), id, lunes("08:45"))).ok).toBe(true);
    expect(await estadoDe(id)).toEqual({ estado: "cancelada", cancelada_por: "recepcionista" });
  });

  it("RN-016 · a las 9:10 devuelve CITA_INICIADA y la cita queda como está", async () => {
    const id = await crearCita("K7MQ2XPA");
    expect(await cancelarComoRecepcionista(bd, new EnviadorFalso(), id, lunes("09:10"))).toEqual({
      ok: false,
      error: "CITA_INICIADA",
    });
    expect(await estadoDe(id)).toEqual({ estado: "reservada", cancelada_por: null });
  });

  it("RN-016 · a las 9:00 en punto la cita ya empezó: CITA_INICIADA", async () => {
    const id = await crearCita("K7MQ2XPA");
    expect(await cancelarComoRecepcionista(bd, new EnviadorFalso(), id, lunes("09:00"))).toEqual({
      ok: false,
      error: "CITA_INICIADA",
    });
  });

  it("RN-018 · una cita ya cancelada devuelve CITA_YA_CANCELADA", async () => {
    const id = await crearCita("K7MQ2XPA", { estado: "cancelada", cancelada_por: "paciente" });
    expect(await cancelarComoRecepcionista(bd, new EnviadorFalso(), id, lunes("08:00"))).toEqual({
      ok: false,
      error: "CITA_YA_CANCELADA",
    });
  });
});

describe("correo de cancelación (T-033)", () => {
  async function correoNoEnviado(id: string) {
    const { data, error } = await bd.from("citas").select("correo_no_enviado").eq("id", id).single();
    if (error) throw error;
    return data.correo_no_enviado;
  }

  it("RN-017 · el paciente cancela: recibe un correo con la fecha y la hora", async () => {
    const id = await crearCita("K7MQ2XPA");
    const enviador = new EnviadorFalso();
    await cancelarComoPaciente(bd, enviador, "K7MQ2XPA", lunes("07:00"));
    expect(enviador.enviados).toHaveLength(1);
    expect(enviador.enviados[0].para).toBe("ana@ejemplo.com");
    expect(enviador.enviados[0].texto).toContain("lunes 14/12/2026");
    expect(enviador.enviados[0].texto).toContain("9:00");
    expect(await correoNoEnviado(id)).toBe(false);
  });

  it("RN-018 · la recepcionista cancela: el paciente también recibe el correo", async () => {
    const id = await crearCita("K7MQ2XPA");
    const enviador = new EnviadorFalso();
    await cancelarComoRecepcionista(bd, enviador, id, lunes("08:45"));
    expect(enviador.enviados).toHaveLength(1);
    expect(enviador.enviados[0].texto).toContain("lunes 14/12/2026");
  });

  it("RN-022 · si el correo falla, la cita queda cancelada y marcada", async () => {
    const id = await crearCita("K7MQ2XPA");
    const enviador = new EnviadorFalso({ fallarEnIntentos: [1] });
    const r = await cancelarComoRecepcionista(bd, enviador, id, lunes("08:45"));
    expect(r.ok).toBe(true);
    expect(await estadoDe(id)).toMatchObject({ estado: "cancelada" });
    expect(await correoNoEnviado(id)).toBe(true);
  });

  it("sin cancelación no hay correo (PLAZO_CANCELACION, CITA_INICIADA, CITA_YA_CANCELADA)", async () => {
    const id = await crearCita("K7MQ2XPA");
    const enviador = new EnviadorFalso();
    await cancelarComoPaciente(bd, enviador, "K7MQ2XPA", lunes("07:30"));
    await cancelarComoRecepcionista(bd, enviador, id, lunes("09:10"));
    await cancelarComoRecepcionista(bd, enviador, id, lunes("08:00"));
    await cancelarComoRecepcionista(bd, enviador, id, lunes("08:10"));
    expect(enviador.enviados).toHaveLength(1);
  });
});

describe("correo_enviado en el resultado (para P-07)", () => {
  it("dice si el correo se envió", async () => {
    await crearCita("K7MQ2XPA");
    const r = await cancelarComoPaciente(bd, new EnviadorFalso({ fallarEnIntentos: [1] }), "K7MQ2XPA", lunes("07:00"));
    expect(r).toMatchObject({ ok: true, valor: { correo_enviado: false } });
  });
});
